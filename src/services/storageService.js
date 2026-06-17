import { initialSkills } from '../data/options';

const STORAGE_KEY = 'community-skill-swap-skills';
const USER_STORAGE_KEY = 'community-skill-swap-user';

const defaultUser = {
  name: '访客',
};

export function loadSkills() {
  try {
    const storedSkills = localStorage.getItem(STORAGE_KEY);
    if (!storedSkills) {
      saveSkills(initialSkills);
      return initialSkills;
    }

    const parsed = JSON.parse(storedSkills);
    return Array.isArray(parsed) ? parsed : initialSkills;
  } catch (error) {
    console.warn('Unable to read local skill data.', error);
    return initialSkills;
  }
}

export function saveSkills(skills) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
}

export function resetSkills() {
  saveSkills(initialSkills);
  return initialSkills;
}

export function loadCurrentUser() {
  try {
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    if (!stored) {
      saveCurrentUser(defaultUser);
      return { ...defaultUser };
    }
    const parsed = JSON.parse(stored);
    return parsed && parsed.name ? parsed : { ...defaultUser };
  } catch (error) {
    console.warn('Unable to read user data.', error);
    return { ...defaultUser };
  }
}

export function saveCurrentUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}
