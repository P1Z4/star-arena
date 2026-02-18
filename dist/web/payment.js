/**
 * 充值支付服务 - 对接微信/支付宝扫码支付
 * 配置 VITE_PAYMENT_API_URL 环境变量启用真实支付；否则使用模拟模式
 */
const API_BASE = (typeof import.meta !== "undefined" && import.meta.env?.VITE_PAYMENT_API_URL) ?? "";
/** 生成二维码图片 URL（使用公开 QR 服务） */
export function getQRImageUrl(codeUrl, size = 160) {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(codeUrl)}`;
}
/** 创建充值订单，返回 orderId 和 codeUrl */
export async function createRechargeOrder(yuan, coins) {
    if (!API_BASE)
        return null;
    try {
        const res = await fetch(`${API_BASE}/payment/create`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ yuan, coins }),
        });
        if (!res.ok)
            return null;
        const data = await res.json();
        if (data?.orderId && data?.codeUrl)
            return { orderId: data.orderId, codeUrl: data.codeUrl };
        return null;
    }
    catch {
        return null;
    }
}
/** 轮询支付状态 */
export async function pollPaymentStatus(orderId) {
    if (!API_BASE)
        return null;
    try {
        const res = await fetch(`${API_BASE}/payment/status?orderId=${encodeURIComponent(orderId)}`);
        if (!res.ok)
            return null;
        const data = await res.json();
        if (data?.status)
            return { status: data.status };
        return null;
    }
    catch {
        return null;
    }
}
/** 是否配置了真实支付 API */
export function isRealPaymentEnabled() {
    return Boolean(API_BASE);
}
