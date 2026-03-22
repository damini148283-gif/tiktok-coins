// Standalone TikTok username search and profile extraction logic.
// This is extracted from the app's tiktok.js so it can be reused elsewhere.

class TikTokProfileSearch {
    constructor(options = {}) {
        this.debounceTimer = null;
        this.corsProxies = options.corsProxies || [
            { url: 'https://api.codetabs.com/v1/proxy?quest=', encode: true }
        ];
    }

    normalizeUsername(query) {
        if (!query) {
            return '';
        }

        let cleanUsername = query.trim();

        // Support pasted TikTok profile links like https://www.tiktok.com/@username
        const tiktokUrlMatch = cleanUsername.match(/tiktok\.com\/@([^/?#]+)/i);
        if (tiktokUrlMatch) {
            cleanUsername = tiktokUrlMatch[1];
        }

        // Accept @username, #username, $username, or plain username
        cleanUsername = cleanUsername.replace(/^[@#$]+/, '');

        return cleanUsername;
    }

    async searchUser(query) {
        const username = this.normalizeUsername(query);
        if (username.length < 1) {
            return [];
        }

        return this.scrapeTikTokProfile(username);
    }

    async scrapeTikTokProfile(username) {
        const tiktokUrl = `https://www.tiktok.com/@${username}`;

        for (const proxy of this.corsProxies) {
            try {
                const fetchUrl = proxy.encode
                    ? proxy.url + encodeURIComponent(tiktokUrl)
                    : proxy.url + tiktokUrl;

                const response = await fetch(fetchUrl, {
                    headers: {
                        Accept: 'text/html,application/xhtml+xml'
                    }
                });

                if (!response.ok) {
                    continue;
                }

                const html = await response.text();
                if (html.length < 1000) {
                    continue;
                }

                const userInfo = this.extractUserInfo(html, username);
                if (userInfo) {
                    return [userInfo];
                }
            } catch (error) {
                console.error('TikTok proxy failed:', error.message);
            }
        }

        return [];
    }

    extractUserInfo(html, fallbackUsername) {
        const patterns = {
            uniqueId: /"uniqueId":"([^"]+)"/,
            nickname: /"nickname":"([^"]+)"/,
            verified: /"verified":(true|false)/,
            avatarLarger: /"avatarLarger":"([^"]+)"/,
            avatarMedium: /"avatarMedium":"([^"]+)"/,
            avatarThumb: /"avatarThumb":"([^"]+)"/,
            followerCount: /"followerCount":(\d+)/
        };

        const extract = (pattern) => {
            const match = html.match(pattern);
            return match ? match[1] : null;
        };

        const uniqueId = extract(patterns.uniqueId);
        const nickname = extract(patterns.nickname);

        if (!uniqueId && !nickname) {
            return null;
        }

        let avatar = extract(patterns.avatarLarger)
            || extract(patterns.avatarMedium)
            || extract(patterns.avatarThumb);

        if (avatar) {
            avatar = avatar.replace(/\\u002F/g, '/').replace(/\\\//g, '/');
        }

        const verified = extract(patterns.verified) === 'true';
        const followers = parseInt(extract(patterns.followerCount), 10) || 0;

        return {
            username: uniqueId || fallbackUsername,
            nickname: nickname || fallbackUsername,
            avatar: avatar || 'https://via.placeholder.com/100',
            verified,
            followers
        };
    }

    formatFollowers(count) {
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        }

        if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }

        return String(count);
    }

    createSearchController({
        input,
        onLoading,
        onResults,
        onEmpty,
        onReset,
        debounceMs = 0
    }) {
        if (!input) {
            throw new Error('createSearchController requires an input element');
        }

        let lastToken = 0; // prevents stale responses from overwriting newer input

        const runSearch = async (query, token) => {
            const users = await this.searchUser(query);

            // ignore slower, outdated responses
            if (token !== lastToken) {
                return;
            }

            if (users.length > 0) {
                if (typeof onResults === 'function') {
                    onResults(users, query);
                }
                return;
            }

            if (typeof onEmpty === 'function') {
                onEmpty(query);
            }
        };

        const handleInput = () => {
            const query = input.value.trim();
            clearTimeout(this.debounceTimer);

            const token = ++lastToken;

            if (query.length < 1) {
                if (typeof onReset === 'function') {
                    onReset(query);
                }
                return;
            }

            if (typeof onLoading === 'function') {
                onLoading(query);
            }

            if (debounceMs <= 0) {
                runSearch(query, token);
                return;
            }

            this.debounceTimer = setTimeout(() => runSearch(query, token), debounceMs);
        };

        input.addEventListener('input', handleInput);

        return {
            destroy: () => {
                clearTimeout(this.debounceTimer);
                input.removeEventListener('input', handleInput);
            }
        };
    }
}

if (typeof window !== 'undefined') {
    window.TikTokProfileSearch = TikTokProfileSearch;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TikTokProfileSearch;
}
