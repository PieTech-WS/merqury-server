import { BaseAdapter } from '../BaseAdapter';
import { UnifiedRequest, UnifiedResponse, PlatformCapabilities } from '../../types';

export class OneBotAdapter extends BaseAdapter {
    private httpEndpoint: string;
    private accessToken?: string;

    constructor(config: any) {
        super(config);
        this.httpEndpoint = config.httpEndpoint;
        this.accessToken = config.accessToken;
    }

    async connect(): Promise<void> {
        try {
            const response = await this.makeRequest('get_status', {});
            this.isConnected = response.status === 'ok';
        } catch (error: any) {
            this.isConnected = false;
            throw new Error(`OneBot connection test failed: ${error.message}`);
        }
    }

    async disconnect(): Promise<void> {
        this.isConnected = false;
    }

    async handleRequest(request: UnifiedRequest): Promise<UnifiedResponse> {
        if (!this.supportsAction(request.action)) {
            return this.error(`Unsupported action: ${request.action}`, 1404, request.echo);
        }

        try {
            const result = await this.makeRequest(request.action, request.params || {});
            return this.success(result, request.echo);
        } catch (error: any) {
            return this.error(error.message, 1500, request.echo);
        }
    }

    getCapabilities(): PlatformCapabilities {
        return {
            supports: [
                'send_message',
                'send_private_msg',
                'send_group_msg',
                'send_voice',
                'send_record',
                'get_msg',
                'delete_msg',
                'get_login_info',
                'get_friend_list',
                'get_group_list',
                'get_group_info',
                'get_group_member_list',
                'get_group_member_info'
            ],
            extensions: [
                'onebot.extended',
                'cqhttp.compatibility'
            ]
        };
    }

    private async makeRequest(action: string, params: any): Promise<any> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };

        if (this.accessToken) {
            headers['Authorization'] = `Bearer ${this.accessToken}`;
        }

        const response = await fetch(`${this.httpEndpoint}/${action}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(params)
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    }
}