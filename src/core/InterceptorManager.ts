import { Interceptor, InterceptorContext, InterceptorResult, InterceptorManager as IInterceptorManager } from '../types/interceptor';
import { UnifiedResponse } from '../types';

export class InterceptorManager implements IInterceptorManager {
    private interceptors: Map<string, Interceptor> = new Map();

    register(interceptor: Interceptor): void {
        if (this.interceptors.has(interceptor.name)) {
            throw new Error(`Interceptor ${interceptor.name} already exists`);
        }
        this.interceptors.set(interceptor.name, interceptor);
    }

    unregister(name: string): void {
        this.interceptors.delete(name);
    }

    getInterceptors(): Interceptor[] {
        return Array.from(this.interceptors.values())
            .sort((a, b) => a.priority - b.priority);
    }

    async executeBefore(context: InterceptorContext): Promise<InterceptorResult | null> {
        const interceptors = this.getInterceptors();

        for (const interceptor of interceptors) {
            if (interceptor.match && !(await interceptor.match(context))) {
                continue;
            }

            if (interceptor.before) {
                const result = await interceptor.before(context);
                if (result && result.handled) {
                    return result;
                }

                if (result?.modifiedRequest) {
                    context.request = result.modifiedRequest;
                    context.params = result.modifiedRequest.params || {};
                }

                if (result?.continue === false) {
                    return { handled: true, response: undefined };
                }
            }
        }

        return null;
    }

    async executeAfter(context: InterceptorContext, response: UnifiedResponse): Promise<UnifiedResponse> {
        const interceptors = this.getInterceptors();
        let currentResponse = response;

        for (const interceptor of interceptors) {
            if (interceptor.match && !(await interceptor.match(context))) {
                continue;
            }

            if (interceptor.after) {
                const newResponse = await interceptor.after(context, currentResponse);
                if (newResponse) {
                    currentResponse = newResponse;
                }
            }
        }

        return currentResponse;
    }

    async executeError(context: InterceptorContext, error: Error): Promise<InterceptorResult | null> {
        const interceptors = this.getInterceptors();

        for (const interceptor of interceptors) {
            if (interceptor.match && !(await interceptor.match(context))) {
                continue;
            }

            if (interceptor.error) {
                const result = await interceptor.error(context, error);
                if (result && result.handled) {
                    return result;
                }
            }
        }

        return null;
    }
}