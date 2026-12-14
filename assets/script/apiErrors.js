// Preserve the structured API message, never raw bodies or credentials.
export class ApiError extends Error {
  constructor(code, status = 0, category = 'api', serverMessage = '') {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.category = category;
    this.serverMessage = serverMessage;
  }
}
export const abortError = signal => new ApiError(signal?.reason === 'deadline' ? 'TIMEOUT' : 'CANCELED', 0, 'abort');
const byStatus = {400:'INVALID_INPUT',401:'UNAUTHORIZED',403:'FORBIDDEN',404:'NOT_FOUND',409:'CONFLICT',413:'INVALID_BODY',429:'RATE_LIMITED',500:'INTERNAL_ERROR',502:'SERVER_UNAVAILABLE',503:'SERVER_UNAVAILABLE',504:'SERVER_UNAVAILABLE'};
export function httpError(status, code, payload) {
  const safeCode = typeof code === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(code) ? code : null;
  const serverMessage = [payload?.message, payload?.error?.message, typeof payload?.error === 'string' ? payload.error : null].find(v => typeof v === 'string' && v.trim());
  return new ApiError(safeCode || byStatus[status] || 'API_ERROR', status, 'http', serverMessage || '');
}
const messages = {
  USERNAME_EXISTS:'此帳號已被使用，請改用其他帳號或直接登入。', INVALID_INPUT:'請確認帳號與密碼格式。', INVALID_BODY:'請求格式不正確，請重新輸入。',
  INVALID_CREDENTIALS:'帳號或密碼錯誤，請再確認一次。', UNAUTHORIZED:'登入已失效，請重新登入。', INVALID_TOKEN:'登入已失效，請重新登入。', NO_REFRESH_TOKEN:'尚未登入，請先登入。',
  AUTH_BUSY:'帳號狀態正在更新，請稍後再試。', API_DISABLED:'線上服務尚未設定，仍可訪客遊玩。', TIMEOUT:'伺服器回應逾時，請稍後重試或訪客遊玩。', CANCELED:'已取消連線。', STALE:'登入狀態已變更，請重新操作。',
  NETWORK:'無法連線，請檢查網路或伺服器狀態。', OFFLINE:'目前沒有網路連線，仍可訪客遊玩。', INVALID_RESPONSE:'伺服器回應格式異常，可能正在啟動中。',
  ORIGIN_FORBIDDEN:'目前網站來源未獲伺服器允許，請聯絡維護者。', FORBIDDEN:'目前無法存取此服務。', PROFILE_NOT_FOUND:'找不到玩家資料，請聯絡維護者。', NOT_FOUND:'找不到線上服務。', CONFLICT:'資料狀態已變更，請重新操作。', RATE_LIMITED:'操作過於頻繁，請稍後再試。',
  INTERNAL_ERROR:'伺服器暫時發生錯誤，請稍後重試。', SERVER_UNAVAILABLE:'伺服器暫時無法使用，請稍後重試。', DATABASE_UNAVAILABLE:'資料服務暫時無法使用。',
  STAGE_INACTIVE:'此關尚未開放線上挑戰。', STAGE_NOT_FOUND:'找不到此關卡。', INVALID_STAGE:'關卡設定有誤。', INVALID_SCORE:'本次計分未通過驗證。', SESSION_TOO_SHORT:'挑戰時間不足，可稍後重試本次結算。', SESSION_EXPIRED:'挑戰場次已過期。', SESSION_USED:'此場次已不可使用，請查看最新紀錄。', SESSION_NOT_FOUND:'找不到此次挑戰場次。'
};
export function errorMessage(error, fallback = '線上服務暫時無法使用，可稍後重試或訪客遊玩。') {
  return error?.serverMessage || messages[error?.code] || messages[byStatus[error?.status]] || fallback;
}

// A transport failure has no HTTP response; do not fabricate a status code.
export function formatError(error, fallback) {
  const status = error?.status;
  const prefix = Number.isInteger(status) && status > 0 ? `HTTP ${status}` : 'HTTP —（未取得狀態碼）';
  return `${prefix} · ${errorMessage(error, fallback)}`;
}
