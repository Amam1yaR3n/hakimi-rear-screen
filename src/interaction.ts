import type { RankItem, MyRank, Profile } from './leaderboard';
import type { CharacterId } from './config';
export const AUTHOR_ID = '137429365';
export const VIDEO_ID = 'BV13Se16TE6Q';
// Missing salary permission in older callers is treated as locked when gating is enabled.
// Legacy internal reward key `hite` still represents following the author, now unlocking Dai cat.
export type Entitlements = { banana: boolean; hite: boolean; salary?: boolean };
// Set to true to restore interaction requirements for characters and their weapons.
export const REQUIRE_CHARACTER_INTERACTION = false;
export const lockedEntitlements = (): Entitlements => ({ banana: false, hite: false, salary: false });
export function canUseCharacter(id: CharacterId, access: Entitlements) {
    if (!REQUIRE_CHARACTER_INTERACTION) return true;
    return id === 'hakimi' || (id === 'banana-cat' ? access.banana : id === 'salary-cat' ? !!access.salary : access.hite);
}
type RewardState = { unlocked: boolean; pending: boolean; error: string };
type VideoAction = { status: string; bvid: string; liked: boolean; coinCount: number; favorited: boolean };
interface ToySDK {
    getUserProfile(): Promise<Profile>;
    submitScore(request: { board: number; score: number }): Promise<{ score: number }>;
    getRankList(request: { board: number; period: string; limit: number }): Promise<RankItem[]>;
    getMyRank(request: { board: number; period: string }): Promise<MyRank>;
    isSupport(ability: string): Promise<boolean>;
    navigate(request: { type: 'space' | 'video'; id: string }): Promise<void>;
    getAuthorRelation(): Promise<{ status: string; data?: { isFollowing: boolean } }>;
    getVideoUserActions(request: { videos: { bvid: string }[] }): Promise<{ status?: string; items?: VideoAction[] }>;
}
declare global { interface Window { toy?: ToySDK } }
function bounded<T>(promise: Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error('timeout')), 8000);
        promise.then(resolve, reject).finally(() => clearTimeout(timer));
    });
}
function failure(value: unknown): string {
    const e = value as { type?: string; message?: string } | undefined;
    const message = typeof value === 'string' ? value : `${e?.type ?? ''} ${e?.message ?? ''}`;
    if (/login|auth|登录/i.test(message)) return '请先登录哔哩哔哩';
    if (/unsupported|not_support/i.test(message)) return '请在 B站 Toy 中验证';
    if (/timeout/i.test(message)) return '验证超时';
    return '验证失败，请重试';
}
export class Interaction {
    banana: RewardState = { unlocked: false, pending: false, error: '' };
    salary: RewardState = { unlocked: false, pending: false, error: '' };
    hite: RewardState = { unlocked: false, pending: false, error: '' };
    navigationError = '';
    private navigationSupported = false;
    private generation = 0;
    private pending?: Promise<void>;
    get access(): Entitlements { return { banana: this.banana.unlocked, hite: this.hite.unlocked, salary: this.salary.unlocked }; }
    constructor() { void this.prepareNavigation(); }
    private async prepareNavigation() {
        try { this.navigationSupported = !!window.toy && await bounded(window.toy.isSupport('navigate')); }
        catch { this.navigationSupported = false; }
    }
    // Called directly from the canvas pointer handler so navigate retains the user gesture.
    navigate(type: 'space' | 'video') {
        this.navigationError = '';
        const id = type === 'space' ? AUTHOR_ID : VIDEO_ID;
        if (this.navigationSupported && window.toy) {
            void window.toy.navigate({ type, id }).catch(() => { this.navigationError = '跳转失败，请再次点击'; });
        } else {
            const url = type === 'space' ? `https://space.bilibili.com/${id}` : `https://www.bilibili.com/video/${id}/`;
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    }
    refresh(invalidate = false): Promise<void> {
        if (this.pending && !invalidate) return this.pending;
        const generation = ++this.generation;
        this.banana = { unlocked: false, pending: true, error: '' };
        this.hite = { unlocked: false, pending: true, error: '' };
        this.salary = { unlocked: false, pending: true, error: '' };
        const query = async (kind: 'banana' | 'hite') => {
            let state: RewardState;
            let salaryUnlocked = false;
            try {
                const sdk = window.toy;
                const ability = kind === 'banana' ? 'getVideoUserActions' : 'getAuthorRelation';
                if (!sdk || !await bounded(sdk.isSupport(ability))) throw new Error('unsupported');
                let unlocked = false;
                if (kind === 'banana') {
                    const response = await bounded(sdk.getVideoUserActions({ videos: [{ bvid: VIDEO_ID }] }));
                    const item = response.items?.find(item => item.bvid === VIDEO_ID);
                    if (!item || item.status !== 'ok') throw new Error(item?.status ?? response.status ?? 'invalid_response');
                    salaryUnlocked = item.favorited === true;
                    unlocked = item.liked === true && item.coinCount >= 1 && item.favorited === true;
                } else {
                    const response = await bounded(sdk.getAuthorRelation());
                    if (response.status !== 'ok' || typeof response.data?.isFollowing !== 'boolean') throw new Error(response.status);
                    unlocked = response.data.isFollowing;
                }
                state = { unlocked, pending: false, error: '' };
            } catch (error) { state = { unlocked: false, pending: false, error: failure(error) }; }
            if (generation === this.generation) {
                this[kind] = state;
                // Both rewards use the same video response, but have independent conditions.
                if (kind === 'banana') this.salary = { ...state, unlocked: salaryUnlocked };
            }
        };
        this.pending = Promise.all([query('banana'), query('hite')]).then(() => {}).finally(() => {
            if (generation === this.generation) this.pending = undefined;
        });
        void this.prepareNavigation();
        return this.pending;
    }
    async settledAccess(): Promise<Entitlements> {
        if (!REQUIRE_CHARACTER_INTERACTION) return this.access;
        await this.refresh();
        while (this.pending) await this.pending;
        return this.access;
    }
}
