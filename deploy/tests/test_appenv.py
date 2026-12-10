"""Unit tests of deploy/ansible/filter_plugins/appenv.py.
Run: python3 -m unittest discover -s deploy/tests -v"""

import os
import subprocess
import sys
import unittest

sys.dont_write_bytecode = True

HERE = os.path.dirname(os.path.abspath(__file__))
PLUGIN = os.path.join(HERE, "..", "ansible", "filter_plugins", "appenv.py")
SCHEMA = os.path.join(HERE, "..", "env", "app-env.schema.yml")
sys.path.insert(0, os.path.dirname(PLUGIN))

import appenv  # noqa: E402

VALID = """
# comment
BACKEND_URL=https://api.taytrongbantay.test
export BACKEND_TIMEOUT_MS=20000
GATEWAY_GUARD_SECRET="p@ss=word #1 0123456789abcdef0123456789"
SITE_HOSTS_TAYTRONGBANTAY_COM='taytrongbantay.test, www.taytrongbantay.test'
GHCR_USERNAME=bot
GHCR_TOKEN=ghp_x
"""


def check(text):
    return appenv.app_env(text, appenv._load_schema(SCHEMA))


class ParseTest(unittest.TestCase):

    def test_comments_export_and_quotes(self):
        values, errors = appenv.parse_dotenv(VALID)
        self.assertEqual([], errors)
        self.assertEqual("20000", values["BACKEND_TIMEOUT_MS"])
        self.assertEqual("p@ss=word #1 0123456789abcdef0123456789", values["GATEWAY_GUARD_SECRET"])
        self.assertEqual("taytrongbantay.test, www.taytrongbantay.test", values["SITE_HOSTS_TAYTRONGBANTAY_COM"])

    def test_malformed_lines(self):
        _, errors = appenv.parse_dotenv("NOT A LINE\nlower=x\nA=1\nA=2\n")
        self.assertEqual(3, len(errors))
        self.assertIn("line 1: expected KEY=value", errors)
        self.assertIn("A: defined twice (line 4)", errors)


class ValidateTest(unittest.TestCase):

    def test_valid_file_is_split_by_kind_with_defaults(self):
        result = check(VALID)
        self.assertEqual([], result["errors"])
        self.assertEqual("/api/v1", result["env"]["BACKEND_API_PREFIX"])
        self.assertEqual("7200", result["env"]["GATEWAY_GUARD_TTL_SECONDS"])
        self.assertEqual("20000", result["env"]["BACKEND_TIMEOUT_MS"])
        self.assertEqual({"GATEWAY_GUARD_SECRET"}, set(result["secrets"]))
        self.assertEqual({"GHCR_USERNAME", "GHCR_TOKEN"}, set(result["deploy"]))
        self.assertNotIn("GATEWAY_GUARD_SECRET", result["env"])
        self.assertNotIn("GHCR_TOKEN", result["env"])

    def test_site_hosts_pattern(self):
        result = check(VALID + "SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM=quiz.taytrongbantay.test\n")
        self.assertEqual([], result["errors"])
        self.assertEqual("quiz.taytrongbantay.test", result["env"]["SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM"])
        errors = "\n".join(check(VALID + "SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM=\nSITE_HOSTS_TEACHER=https://t.test/x\n")["errors"])
        self.assertIn("SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM: empty", errors)
        self.assertIn("SITE_HOSTS_TEACHER: must be hostnames", errors)

    def test_missing_required(self):
        result = check(VALID.replace("BACKEND_URL=https://api.taytrongbantay.test", ""))
        self.assertIn("BACKEND_URL: required", result["errors"])

    def test_unknown_reserved_and_rejected_keys(self):
        result = check(VALID + "BACKEND_ULR=x\nAPP_VERSION=1\nSITES=taytrongbantay.com\nPORT=3000\nHOSTNAME=0.0.0.0\n"
                               "GATEWAY_GUARD_SECRET_FILE=/x\nNEXT_PUBLIC_API=x\n")
        errors = "\n".join(result["errors"])
        self.assertIn("BACKEND_ULR: unknown variable", errors)
        for key in ("APP_VERSION", "SITES", "PORT", "HOSTNAME", "GATEWAY_GUARD_SECRET_FILE"):
            self.assertIn(key + ": set by the deploy itself", errors)
        self.assertIn("NEXT_PUBLIC_API: not allowed (inlined at build time", errors)

    def test_formats(self):
        result = check(VALID.replace("https://api.taytrongbantay.test", "api.taytrongbantay.test")
                       + "BACKEND_API_PREFIX=api/v1\nGATEWAY_GUARD_TTL_SECONDS=soon\n")
        errors = "\n".join(result["errors"])
        for key in ("BACKEND_URL", "BACKEND_API_PREFIX", "GATEWAY_GUARD_TTL_SECONDS"):
            self.assertIn(key + ":", errors)

    def test_bounds(self):
        errors = "\n".join(check(VALID.replace("BACKEND_TIMEOUT_MS=20000", "BACKEND_TIMEOUT_MS=5"))["errors"])
        self.assertIn("BACKEND_TIMEOUT_MS: must be >= 100", errors)

    def test_short_gateway_secret(self):
        result = check(VALID.replace("p@ss=word #1 0123456789abcdef0123456789", "short"))
        self.assertIn("GATEWAY_GUARD_SECRET: must be at least 32 bytes long", result["errors"])

    def test_errors_never_contain_values(self):
        result = check(VALID.replace("p@ss=word #1 0123456789abcdef0123456789", "TOPSECRET")
                       + "BACKEND_TIMEOUT_MS2=TOPSECRET\nSITE_HOSTS_X=TOPSECRET/\n")
        self.assertTrue(result["errors"])
        self.assertNotIn("TOPSECRET", "\n".join(result["errors"]))


class CliTest(unittest.TestCase):

    def run_cli(self, *args, stdin=""):
        return subprocess.run([sys.executable, "-B", PLUGIN, *args], input=stdin, capture_output=True, text=True)

    def test_check(self):
        self.assertEqual(0, self.run_cli("check", SCHEMA, stdin=VALID).returncode)
        failed = self.run_cli("check", SCHEMA, stdin="")
        self.assertEqual(1, failed.returncode)
        self.assertIn("BACKEND_URL: required", failed.stderr)

    def test_template_lists_every_variable_and_fails_until_filled(self):
        template = self.run_cli("template", SCHEMA)
        self.assertEqual(0, template.returncode)
        for key in appenv._load_schema(SCHEMA)["variables"]:
            self.assertIn("\n%s=" % key, template.stdout)
        self.assertIn("\nSITE_HOSTS_TAYTRONGBANTAY_COM=", template.stdout)
        self.assertEqual(1, self.run_cli("check", SCHEMA, stdin=template.stdout).returncode)


if __name__ == "__main__":
    unittest.main()
