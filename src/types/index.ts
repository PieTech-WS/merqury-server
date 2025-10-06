// 统一请求协议
export interface UnifiedRequest {
    action: string;
    params?: Record<string, any>;
    echo?: string;
    adapter?: string;
    platform?: string;
    timestamp?: number;
    version?: string;
}

export interface UnifiedResponse {
    status: 'ok' | 'failed';
    retcode: number;
    data?: any;
    message?: string;
    echo?: string;
    timestamp: number;
}

// 适配器配置
export interface AdapterConfig {
    name: string;
    type: string;
    enabled: boolean;
    weight?: number;
    endpoints?: string[];
    [key: string]: any;
}

// 消息类型
export interface Message {
    type: string;
    data: any;
}

export interface SendMessageParams {
    chat_id: string | number;
    message: Message | Message[];
    message_type?: 'private' | 'group';
    auto_escape?: boolean;
}

// 平台能力声明
export interface PlatformCapabilities {
    supports: string[];
    extensions: string[];
}