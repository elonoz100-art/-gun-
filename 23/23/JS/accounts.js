const ACCOUNTS_KEY = 'elonGameAccounts';
const ACTIVE_PLAYER_KEY = 'elonGameActivePlayer';
const PASSWORD_ITERATIONS = 120000;
const ALLOWED_WEAPONS = new Set(['basic', 'regular', 'blue', 'gold', 'neon', 'sword', 'plasma', 'laser', 'nova', 'frost', 'ember', 'venom', 'cosmic', 'storm', 'royal', 'carbon', 'pulse', 'solar']);

function readAccounts() {
    const stored = localStorage.getItem(ACCOUNTS_KEY);
    if (!stored) return {};

    let accounts;
    try {
        accounts = JSON.parse(stored);
    } catch {
        throw new Error('נתוני החשבונות בדפדפן אינם תקינים.');
    }

    if (!accounts || typeof accounts !== 'object' || Array.isArray(accounts)) {
        throw new Error('נתוני החשבונות בדפדפן אינם תקינים.');
    }

    return accounts;
}

function writeAccounts(accounts) {
    try {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
        throw new Error('לא ניתן לשמור חשבון בדפדפן הזה.');
    }
}

function normalizeUsername(username) {
    const cleanUsername = String(username).trim();
    if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(cleanUsername)) {
        throw new Error('שם המשתמש צריך להכיל 3 עד 20 אותיות, מספרים, נקודה, מקף או קו תחתון.');
    }
    return cleanUsername;
}

function toHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let index = 0; index < bytes.length; index++) {
        bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
    }
    return bytes;
}

async function derivePasswordHash(password, saltHex) {
    if (!globalThis.crypto?.subtle) {
        throw new Error('יצירת חשבון דורשת פתיחה דרך localhost או HTTPS.');
    }

    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits({
        name: 'PBKDF2',
        salt: fromHex(saltHex),
        iterations: PASSWORD_ITERATIONS,
        hash: 'SHA-256'
    }, keyMaterial, 256);

    return toHex(new Uint8Array(bits));
}

function safeProgress(account, username) {
    const savedWeapons = Array.isArray(account.ownedWeapons)
        ? account.ownedWeapons.filter(id => ALLOWED_WEAPONS.has(id))
        : [];
    const ownedWeapons = [...new Set(['basic', ...savedWeapons])];
    const currentWeaponId = ownedWeapons.includes(account.currentWeaponId)
        ? account.currentWeaponId
        : 'basic';
    const savedScore = Number(account.score);
    const savedStage = Number(account.highestStage);

    return {
        username,
        score: Number.isFinite(savedScore) ? Math.max(0, savedScore) : 0,
        highestStage: Number.isSafeInteger(savedStage) ? Math.max(1, savedStage) : 1,
        scoreMultiplier: account.scoreMultiplier === 2 ? 2 : 1,
        ownedWeapons,
        currentWeaponId,
        multiplierPurchased: Boolean(account.multiplierPurchased)
    };
}

export async function registerAccount(username, password) {
    const cleanUsername = normalizeUsername(username);
    if (password.length < 6) {
        throw new Error('הסיסמה חייבת להכיל לפחות 6 תווים.');
    }

    const accounts = readAccounts();
    const accountKey = cleanUsername.toLocaleLowerCase();
    if (accounts[accountKey]) {
        throw new Error('שם המשתמש כבר קיים. אפשר להתחבר או לבחור שם אחר.');
    }

    if (!globalThis.crypto?.getRandomValues) {
        throw new Error('יצירת חשבון דורשת פתיחה דרך localhost או HTTPS.');
    }

    const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    accounts[accountKey] = {
        username: cleanUsername,
        salt,
        passwordHash: await derivePasswordHash(password, salt),
        score: 0,
        highestStage: 1,
        scoreMultiplier: 1,
        ownedWeapons: ['basic'],
        currentWeaponId: 'basic',
        multiplierPurchased: false
    };
    writeAccounts(accounts);
    return safeProgress(accounts[accountKey], cleanUsername);
}

export async function authenticateAccount(username, password) {
    const cleanUsername = normalizeUsername(username);
    const accounts = readAccounts();
    const account = accounts[cleanUsername.toLocaleLowerCase()];

    if (!account || typeof account.salt !== 'string' || typeof account.passwordHash !== 'string') {
        throw new Error('שם המשתמש או הסיסמה אינם נכונים.');
    }

    const enteredHash = await derivePasswordHash(password, account.salt);
    if (enteredHash.length !== account.passwordHash.length) {
        throw new Error('שם המשתמש או הסיסמה אינם נכונים.');
    }

    let mismatch = 0;
    for (let index = 0; index < enteredHash.length; index++) {
        mismatch |= enteredHash.charCodeAt(index) ^ account.passwordHash.charCodeAt(index);
    }
    if (mismatch !== 0) {
        throw new Error('שם המשתמש או הסיסמה אינם נכונים.');
    }

    return safeProgress(account, account.username || cleanUsername);
}

export function saveAccountProgress(username, progress) {
    if (!username) return;

    const accounts = readAccounts();
    const account = accounts[String(username).trim().toLocaleLowerCase()];
    if (!account) return;

    const savedScore = Number(progress.score);
    const savedStage = Number(progress.highestStage);
    const ownedWeapons = Array.isArray(progress.ownedWeapons)
        ? [...new Set(['basic', ...progress.ownedWeapons.filter(id => ALLOWED_WEAPONS.has(id))])]
        : ['basic'];

    account.score = Number.isFinite(savedScore) ? Math.max(0, savedScore) : 0;
    account.highestStage = Number.isSafeInteger(savedStage) ? Math.max(1, savedStage) : 1;
    account.scoreMultiplier = progress.scoreMultiplier === 2 ? 2 : 1;
    account.ownedWeapons = ownedWeapons;
    account.currentWeaponId = ownedWeapons.includes(progress.currentWeaponId)
        ? progress.currentWeaponId
        : 'basic';
    account.multiplierPurchased = Boolean(progress.multiplierPurchased);
    writeAccounts(accounts);
}

export function resetAccount(username) {
    const cleanUsername = normalizeUsername(username);
    const accounts = readAccounts();
    const accountKey = cleanUsername.toLocaleLowerCase();
    const account = accounts[accountKey];
    if (!account) {
        throw new Error('משתמש בשם "' + cleanUsername + '" לא נמצא.');
    }

    account.score = 0;
    account.highestStage = 1;
    account.scoreMultiplier = 1;
    account.ownedWeapons = ['basic'];
    account.currentWeaponId = 'basic';
    account.multiplierPurchased = false;
    writeAccounts(accounts);
    return safeProgress(account, account.username || cleanUsername);
}

export function resetAccountScore(username) {
    const cleanUsername = normalizeUsername(username);
    const accounts = readAccounts();
    const accountKey = cleanUsername.toLocaleLowerCase();
    const account = accounts[accountKey];
    if (!account) throw new Error('משתמש בשם "' + cleanUsername + '" לא נמצא.');

    account.score = 0;
    writeAccounts(accounts);
    return safeProgress(account, account.username || cleanUsername);
}

export function resetAccountWeapons(username) {
    const cleanUsername = normalizeUsername(username);
    const accounts = readAccounts();
    const accountKey = cleanUsername.toLocaleLowerCase();
    const account = accounts[accountKey];
    if (!account) throw new Error('משתמש בשם "' + cleanUsername + '" לא נמצא.');

    account.ownedWeapons = ['basic'];
    account.currentWeaponId = 'basic';
    writeAccounts(accounts);
    return safeProgress(account, account.username || cleanUsername);
}

export function resetAllAccounts() {
    const accounts = readAccounts();

    for (const account of Object.values(accounts)) {
        account.score = 0;
        account.highestStage = 1;
        account.scoreMultiplier = 1;
        account.ownedWeapons = ['basic'];
        account.currentWeaponId = 'basic';
        account.multiplierPurchased = false;
    }

    writeAccounts(accounts);
}

export function resetAllAccountScores() {
    const accounts = readAccounts();
    for (const account of Object.values(accounts)) account.score = 0;
    writeAccounts(accounts);
}

export function resetAllAccountWeapons() {
    const accounts = readAccounts();
    for (const account of Object.values(accounts)) {
        account.ownedWeapons = ['basic'];
        account.currentWeaponId = 'basic';
    }
    writeAccounts(accounts);
}

export function saveActivePlayer(username) {
    if (!username) return;
    try {
        localStorage.setItem(ACTIVE_PLAYER_KEY, String(username));
    } catch {}
}

export function clearActivePlayer() {
    try {
        localStorage.removeItem(ACTIVE_PLAYER_KEY);
    } catch {}
}

export function getActivePlayerProgress() {
    let username;
    try {
        username = localStorage.getItem(ACTIVE_PLAYER_KEY);
    } catch {
        return null;
    }

    if (!username) return null;

    try {
        const accounts = readAccounts();
        const account = accounts[String(username).trim().toLocaleLowerCase()];
        return account ? safeProgress(account, account.username || username) : null;
    } catch {
        return null;
    }
}
