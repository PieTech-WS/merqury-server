import { UnifiedRequest, UnifiedResponse } from '../types';

export class RequestProcessor {
    static validateRequest(request: any): { valid: boolean; error?: string } {
        if (typeof request !== 'object' || request === null) {
            return { valid: false, error: 'Request must be a JSON object' };
        }

        if (typeof request.action !== 'string') {
            return { valid: false, error: 'Missing or invalid action field' };
        }

        if (request.params && typeof request.params !== 'object') {
            return { valid: false, error: 'Params must be an object' };
        }

        return { valid: true };
    }

    static normalizeRequest(rawRequest: any): UnifiedRequest {
        return {
            action: rawRequest.action,
            params: rawRequest.params || {},
            echo: rawRequest.echo,
            adapter: rawRequest.adapter,
            platform: rawRequest.platform,
            timestamp: rawRequest.timestamp || Date.now(),
            version: rawRequest.version || '1.0'
        };
    }

    static async handleSpecialActions(request: UnifiedRequest, adapterManager: any): Promise<UnifiedResponse | null> {
        if (request.action === 'get_platform_status') {
            const status = adapterManager.getPlatformStatus();
            return {
                status: 'ok',
                retcode: 0,
                data: status,
                echo: request.echo,
                timestamp: Date.now()
            };
        }

        if (request.action === 'get_supported_actions') {
            const adapters = adapterManager.getAllAdapters();
            const supportedActions = new Set<string>();

            adapters.forEach((adapter: any) => {
                const capabilities = adapter.getCapabilities();
                capabilities.supports.forEach((action: string) => supportedActions.add(action));
            });

            return {
                status: 'ok',
                retcode: 0,
                data: {
                    actions: Array.from(supportedActions),
                    adapters: adapters.map((adapter: any) => ({
                        name: adapter.name,
                        capabilities: adapter.getCapabilities()
                    }))
                },
                echo: request.echo,
                timestamp: Date.now()
            };
        }

        return null;
    }
}