import { UnifiedRequest, UnifiedResponse } from './index';

export interface InterceptorContext {
    request: UnifiedRequest;
    adapter: string;
    action: string;
    params: Record<string, any>;
    timestamp: number;
}

export interface InterceptorResult {
    handled: boolean;
    response?: UnifiedResponse;
    continue?: boolean;
    modifiedRequest?: UnifiedRequest;
}

export interface Interceptor {
    name: string;
    priority: number;
    match?(context: InterceptorContext): boolean | Promise<boolean>;
    before?(context: InterceptorContext): Promise<InterceptorResult | void>;
    after?(context: InterceptorContext, response: UnifiedResponse): Promise<UnifiedResponse | void>;
    error?(context: InterceptorContext, error: Error): Promise<InterceptorResult | void>;
}

export interface InterceptorManager {
    register(interceptor: Interceptor): void;
    unregister(name: string): void;
    getInterceptors(): Interceptor[];
}