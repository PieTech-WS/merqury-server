import { UnifiedRequest, UnifiedResponse, AdapterConfig, PlatformCapabilities } from '../types';

export abstract class BaseAdapter {
    public readonly name: string;
    public readonly type: string;
    public readonly config: AdapterConfig;
    public isConnected: boolean = false;

    constructor(config: AdapterConfig) {
        this.name = config.name;
        this.type = config.type;
        this.config = config;
    }

    abstract connect(): Promise<void>;
    abstract disconnect(): Promise<void>;
    abstract handleRequest(request: UnifiedRequest): Promise<UnifiedResponse>;
    abstract getCapabilities(): PlatformCapabilities;

    async initialize(): Promise<void> {}
    async destroy(): Promise<void> {}

    protected createResponse(
        status: 'ok' | 'failed',
        data?: any,
        options: { retcode?: number; message?: string; echo?: string } = {}
    ): UnifiedResponse {
        const { retcode = status === 'ok' ? 0 : 100, message = '', echo } = options;

        return {
            status,
            retcode,
            data,
            message,
            echo,
            timestamp: Date.now()
        };
    }

    protected success(data?: any, echo?: string): UnifiedResponse {
        return this.createResponse('ok', data, { echo });
    }

    protected error(message: string, retcode: number = 100, echo?: string): UnifiedResponse {
        return this.createResponse('failed', undefined, { retcode, message, echo });
    }

    supportsAction(action: string): boolean {
        const capabilities = this.getCapabilities();
        return capabilities.supports.includes(action);
    }
}