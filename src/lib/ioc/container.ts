/**
 * IoC container tối giản, binding theo token có kiểu.
 * `resolve(QUIZ_TOKENS.HealthRepository)` tự suy ra kiểu `IHealthRepository`, không cần generic hay ép kiểu.
 */

declare const TOKEN_TYPE: unique symbol;

export type Token<T> = symbol & { readonly [TOKEN_TYPE]: T };

export function createToken<T>(description: string): Token<T> {
    return Symbol(description) as Token<T>;
}

type Factory<T> = (container: Container) => T;
type Scope = "singleton" | "transient";

interface Binding<T> {
    factory: Factory<T>;
    scope: Scope;
    instance?: T;
}

export class Container {
    private readonly bindings = new Map<symbol, Binding<unknown>>();

    bind<T>(token: Token<T>, factory: Factory<T>, scope: Scope = "singleton"): this {
        this.bindings.set(token, { factory, scope });
        return this;
    }

    resolve<T>(token: Token<T>): T {
        const binding = this.bindings.get(token) as Binding<T> | undefined;
        if (!binding) throw new Error(`IoC: no binding for ${token.description}`);
        if (binding.scope === "transient") return binding.factory(this);
        if (!("instance" in binding)) binding.instance = binding.factory(this);
        return binding.instance as T;
    }
}
