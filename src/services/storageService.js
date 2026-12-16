import { dummyCreationData, dummyPublishedCreationData } from '../assets/assets';

const USER_CREATIONS_PREFIX = 'quickai_creations_';
const COMMUNITY_CREATIONS_KEY = 'quickai_community_creations';

const safeReadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const safeWriteJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // If localStorage quota is exceeded (e.g., large base64 images), trim older image items
    if (Array.isArray(value) && value.length > 1) {
      const trimmed = value.slice(0, Math.max(1, value.length - 2));
      try {
        localStorage.setItem(key, JSON.stringify(trimmed));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
};

export const getUserCreations = (userId) => {
  if (!userId) return dummyCreationData;
  const key = `${USER_CREATIONS_PREFIX}${userId}`;
  const stored = safeReadJson(key, null);
  if (stored !== null) return stored;
  safeWriteJson(key, dummyCreationData);
  return dummyCreationData;
};

export const getCommunityCreations = () => {
  const stored = safeReadJson(COMMUNITY_CREATIONS_KEY, null);
  if (stored !== null) return stored;
  safeWriteJson(COMMUNITY_CREATIONS_KEY, dummyPublishedCreationData);
  return dummyPublishedCreationData;
};

export const saveCreation = (userId, { prompt, content, type, publish = false }) => {
  const now = new Date().toISOString();
  const creation = {
    id: Date.now(),
    user_id: userId || 'anonymous',
    prompt,
    content,
    type,
    publish: Boolean(publish),
    likes: [],
    created_at: now,
    updated_at: now,
  };

  const userKey = `${USER_CREATIONS_PREFIX}${userId || 'anonymous'}`;
  const existing = getUserCreations(userId);
  safeWriteJson(userKey, [creation, ...existing]);

  if (publish && type === 'image') {
    const community = getCommunityCreations();
    safeWriteJson(COMMUNITY_CREATIONS_KEY, [creation, ...community]);
  }

  return creation;
};

export const deleteCreation = (userId, creationId) => {
  const userKey = `${USER_CREATIONS_PREFIX}${userId || 'anonymous'}`;
  const updated = getUserCreations(userId).filter((item) => item.id !== creationId);
  safeWriteJson(userKey, updated);

  const community = getCommunityCreations().filter((item) => item.id !== creationId);
  safeWriteJson(COMMUNITY_CREATIONS_KEY, community);

  return updated;
};

export const toggleCreationLike = (creationId, userId) => {
  if (!userId) return getCommunityCreations();
  const community = getCommunityCreations();
  const updated = community.map((item) => {
    if (item.id !== creationId) return item;
    const likes = Array.isArray(item.likes) ? item.likes : [];
    const hasLiked = likes.includes(userId);
    return {
      ...item,
      likes: hasLiked ? likes.filter((id) => id !== userId) : [...likes, userId],
      updated_at: new Date().toISOString(),
    };
  });
  safeWriteJson(COMMUNITY_CREATIONS_KEY, updated);
  return updated;
};
