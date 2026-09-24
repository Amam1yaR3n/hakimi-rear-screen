export type RankItem = { rank: number; score: number; nickname: string; avatar: string };
export type MyRank = { ranked: boolean; rank: number; score: number };
export type Profile = { nickname: string; avatar: string };
function bounded<T>(promise: Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error('timeout')), 8000);
        promise.then(resolve, reject).finally(() => clearTimeout(timer));
    });
}
export class Leaderboard {
    rows: RankItem[] = [];
    mine?: MyRank;
    profile?: Profile;
    loading = false;
    failed = false;
    private generation = 0;
    private best = 0;
    private submission: Promise<void> = Promise.resolve();
    private observed = false;
    private submitFailed = false;
    record(score: number) { this.observed = true; this.best = Math.max(this.best, score); }
    submit(): Promise<void> {
        if (!this.observed) return Promise.resolve();
        this.submitFailed = false;
        const score = Math.min(16777215, Math.max(0, Math.floor(this.best)));
        this.submission = this.submission.then(async () => {
            const sdk = window.toy;
            if (!sdk || !await bounded(sdk.isSupport('submitScore'))) throw new Error('unsupported');
            await bounded(sdk.submitScore({ board: 1, score }));
        }).catch(() => { this.submitFailed = true; });
        return this.submission;
    }
    async refresh(submitScore = true) {
        const generation = ++this.generation;
        this.loading = true; this.failed = false; this.mine = undefined; this.profile = undefined;
        const sdk = window.toy;
        // Start profile access in the button gesture; the platform owns its consent UI.
        let profile: Promise<Profile | undefined> = Promise.resolve(undefined);
        try { if (sdk && typeof sdk.getUserProfile === 'function') profile = bounded(sdk.getUserProfile()).catch(() => undefined); } catch { }
        const submit = submitScore ? this.submit() : Promise.resolve();
        try {
            if (!sdk || !await bounded(sdk.isSupport('getRankList'))) throw new Error('unsupported');
            await submit;
            if (submitScore && generation === this.generation && this.submitFailed) this.failed = true;
            await Promise.all([
                bounded(sdk.getRankList({ board: 1, period: 'all', limit: 100 })).then(rows => {
                    if (generation === this.generation) this.rows = rows.slice(0, 100);
                }).catch(() => { if (generation === this.generation) this.failed = true; }),
                bounded(sdk.getMyRank({ board: 1, period: 'all' })).then(mine => {
                    if (generation === this.generation) this.mine = mine;
                }).catch(() => {}),
                profile.then(value => { if (generation === this.generation) this.profile = value; }),
            ]);
        } catch { if (generation === this.generation) this.failed = true; }
        finally { if (generation === this.generation) this.loading = false; }
    }
}
