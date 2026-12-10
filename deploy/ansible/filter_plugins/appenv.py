#!/usr/bin/env python3
"""Environment files of the deploy: dotenv parsing and validation against app-env.schema.yml.

Used in two ways:
  * Ansible filter:  {{ lookup('ansible.builtin.unvault', env_file) | app_env(schema) }}
  * CLI (deploy.sh): python3 appenv.py check <schema.yml> < plaintext.env
                     python3 appenv.py template <schema.yml> > new.env

The validation result is a dict: {"env": {...}, "secrets": {...}, "deploy": {...}, "errors": [...]}.
Error messages never contain values.
"""

import re
import sys

KINDS = ("env", "secret", "deploy")
BUCKETS = {"env": "env", "secret": "secrets", "deploy": "deploy"}
KEY_RE = re.compile(r"^[A-Z][A-Z0-9_]*$")
URL_RE = re.compile(r"^https?://[^\s/$.?#][^\s]*$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
HOSTNAME_RE = re.compile(r"^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$")


def parse_dotenv(text):
    """KEY=value lines; blank lines, `#` comments and an optional `export ` prefix are allowed.
    Values may be wrapped in single or double quotes. Returns (values, errors)."""
    values, errors = {}, []
    for number, raw in enumerate((text or "").splitlines(), start=1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].lstrip()
        if "=" not in line:
            errors.append("line %d: expected KEY=value" % number)
            continue
        key, value = line.split("=", 1)
        key, value = key.strip(), value.strip()
        if not KEY_RE.match(key):
            errors.append("line %d: invalid key name %r" % (number, key))
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        if key in values:
            errors.append("%s: defined twice (line %d)" % (key, number))
            continue
        values[key] = value
    return values, errors


def hostnames(value):
    """Hostnames of a comma-separated list (lowercased, blanks dropped)."""
    return [item.strip().lower() for item in value.split(",") if item.strip()]


def check_format(key, value, rule):
    """Error message for a non-empty value, or None."""
    fmt = rule.get("format", "string")
    if fmt == "int":
        if not re.match(r"^-?\d+$", value):
            return "%s: must be an integer" % key
        number = int(value)
        if "min" in rule and number < int(rule["min"]):
            return "%s: must be >= %s" % (key, rule["min"])
        if "max" in rule and number > int(rule["max"]):
            return "%s: must be <= %s" % (key, rule["max"])
    elif fmt == "bool":
        if value not in ("true", "false"):
            return "%s: must be true or false" % key
    elif fmt == "url":
        if not URL_RE.match(value):
            return "%s: must be an http(s) URL" % key
    elif fmt == "email":
        if not EMAIL_RE.match(value):
            return "%s: must be an e-mail address" % key
    elif fmt == "hostlist":
        names = hostnames(value)
        if not names or not all(HOSTNAME_RE.match(name) for name in names):
            return "%s: must be hostnames separated by commas (no scheme, port or path)" % key
    elif fmt != "string":
        return "%s: schema error, unknown format %r" % (key, fmt)
    if "pattern" in rule and not re.search(rule["pattern"], value):
        return "%s: must match %s" % (key, rule["pattern"])
    if "min_length" in rule and len(value.encode("utf-8")) < int(rule["min_length"]):
        return "%s: must be at least %s bytes long" % (key, rule["min_length"])
    return None


def matching_pattern(key, schema):
    for rule in schema.get("patterns") or []:
        if re.match(rule["regex"], key):
            return rule
    return None


def validate(values, schema):
    variables = schema.get("variables") or {}
    dev_only = set(schema.get("dev_only") or [])
    reserved = set(schema.get("reserved") or [])
    reserved |= {key + "_FILE" for key, rule in variables.items() if rule.get("kind") == "secret"}
    rejected = schema.get("rejected") or []
    result = {"env": {}, "secrets": {}, "deploy": {}, "errors": []}
    errors = result["errors"]

    for key in sorted(values):
        reason = next((r["reason"] for r in rejected if re.match(r["regex"], key)), None)
        if reason:
            errors.append("%s: not allowed (%s), remove it" % (key, reason))
        elif key in dev_only:
            errors.append("%s: only for a developer machine, remove it" % key)
        elif key in reserved:
            errors.append("%s: set by the deploy itself, remove it" % key)
        elif key in variables:
            continue
        else:
            rule = matching_pattern(key, schema)
            if rule is None:
                errors.append("%s: unknown variable (typo?), see deploy/env/app-env.schema.yml" % key)
            elif values[key] == "":
                errors.append("%s: empty, set a value or remove the line" % key)
            else:
                problem = check_format(key, values[key], rule)
                if problem:
                    errors.append(problem)
                elif rule.get("kind") not in KINDS:
                    errors.append("%s: schema error, kind must be one of %s" % (key, ", ".join(KINDS)))
                else:
                    result[BUCKETS[rule["kind"]]][key] = values[key]

    for key, rule in variables.items():
        kind = rule.get("kind")
        if kind not in KINDS:
            errors.append("%s: schema error, kind must be one of %s" % (key, ", ".join(KINDS)))
            continue
        value = values.get(key)
        if value is None or value == "":
            if rule.get("required"):
                errors.append("%s: required" % key)
                continue
            value = str(rule.get("default", "")) if value is None else value
        if value != "":
            problem = check_format(key, value, rule)
            if problem:
                errors.append(problem)
                continue
        result[BUCKETS[kind]][key] = value
    return result


def app_env(text, schema):
    """Ansible filter: parse + validate."""
    values, errors = parse_dotenv(text)
    result = validate(values, schema)
    result["errors"] = errors + result["errors"]
    return result


def template(schema):
    lines = [
        "# Environment file of the deploy. Encrypted with ansible-vault: edit with",
        "#   ./deploy.sh env edit <environment>",
        "# Variables: deploy/env/app-env.schema.yml",
        "",
    ]
    for key, rule in (schema.get("variables") or {}).items():
        flags = [rule.get("kind", "env")]
        if rule.get("required"):
            flags.append("required")
        lines.append("# %s (%s)" % (rule.get("description", key), ", ".join(flags)))
        lines.append("%s=%s" % (key, "" if rule.get("required") else rule.get("default", "")))
        lines.append("")
    for rule in schema.get("patterns") or []:
        lines.append("# %s (%s, %s)" % (rule.get("description", rule["regex"]), rule.get("kind", "env"), rule["regex"]))
        if rule.get("example"):
            lines.append("%s=" % rule["example"])
        lines.append("")
    return "\n".join(lines)


class FilterModule(object):
    def filters(self):
        return {"app_env": app_env}


def _load_schema(path):
    import yaml  # shipped with Ansible
    with open(path, "r", encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def main(argv):
    if len(argv) != 3 or argv[1] not in ("check", "template"):
        sys.stderr.write("usage: appenv.py check|template <schema.yml>  (check reads the env file on stdin)\n")
        return 2
    schema = _load_schema(argv[2])
    if argv[1] == "template":
        sys.stdout.write(template(schema))
        return 0
    result = app_env(sys.stdin.read(), schema)
    if result["errors"]:
        for error in result["errors"]:
            sys.stderr.write("  - %s\n" % error)
        return 1
    counts = (len(result["env"]), len(result["secrets"]), len(result["deploy"]))
    sys.stdout.write("OK: %d settings, %d app secrets, %d deploy secrets\n" % counts)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
