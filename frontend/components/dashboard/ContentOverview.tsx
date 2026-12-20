export type Activity = { id: string; action: string; createdAt: string; result?: string };
export const activityLabel = (action: string) => ({ CONTENT_PUBLISHED: 'Website content published', LOGIN: 'Account signed in' }[action] || action.replaceAll('_', ' ').toLowerCase());
export const formatDate = (date: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date(date));
