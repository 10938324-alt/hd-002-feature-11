import { computed, ref, watch } from 'vue';
import { resetSkills as resetStoredSkills, loadSkills, saveSkills, loadCurrentUser, saveCurrentUser } from '../services/storageService';
import { getRankingScore, APPEAL_THRESHOLD } from '../utils/skillMetrics';

const EDIT_WINDOW_MS = 60 * 60 * 1000;

const emptyFilters = {
  category: '全部',
  area: '全部',
};

export function useSkillMarket() {
  const skills = ref(loadSkills());
  const currentUser = ref(loadCurrentUser());
  const selectedSkillId = ref(skills.value[0]?.id || '');
  const filters = ref({ ...emptyFilters });

  watch(
    skills,
    (nextSkills) => {
      saveSkills(nextSkills);
      if (nextSkills.length && !nextSkills.some((skill) => skill.id === selectedSkillId.value)) {
        selectedSkillId.value = nextSkills[0].id;
      }
    },
    { deep: true }
  );

  watch(currentUser, (nextUser) => {
    saveCurrentUser(nextUser);
  }, { deep: true });

  const filteredSkills = computed(() => {
    return skills.value.filter((skill) => {
      const matchesCategory = filters.value.category === '全部' || skill.category === filters.value.category;
      const matchesArea = filters.value.area === '全部' || skill.area === filters.value.area;
      return matchesCategory && matchesArea;
    });
  });

  const selectedSkill = computed(() => {
    return skills.value.find((skill) => skill.id === selectedSkillId.value) || filteredSkills.value[0] || null;
  });

  const rankings = computed(() => {
    return [...skills.value].sort((first, second) => getRankingScore(second) - getRankingScore(first));
  });

  const marketStats = computed(() => {
    const completed = skills.value.reduce((sum, skill) => sum + skill.completedCount, 0);
    const open = skills.value.filter((skill) => skill.status === 'open').length;
    const reviews = skills.value.reduce((sum, skill) => sum + skill.reviews.length, 0);
    return { total: skills.value.length, completed, open, reviews };
  });

  function selectSkill(skillId) {
    selectedSkillId.value = skillId;
  }

  function createSkill(payload) {
    const skill = {
      ...payload,
      id: `skill-${Date.now()}`,
      status: 'open',
      completedCount: 0,
      reviews: [],
      createdAt: new Date().toISOString(),
    };

    skills.value = [skill, ...skills.value];
    selectedSkillId.value = skill.id;
  }

  function updateStatus(skillId, status) {
    skills.value = skills.value.map((skill) => {
      if (skill.id !== skillId) return skill;
      const completedIncrement = status === 'completed' && skill.status !== 'completed' ? 1 : 0;
      return { ...skill, status, completedCount: skill.completedCount + completedIncrement };
    });
  }

  function addReview(skillId, review) {
    skills.value = skills.value.map((skill) => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        reviews: [
          {
            ...review,
            id: `review-${Date.now()}`,
            createdAt: new Date().toISOString(),
            appealCount: 0,
            appealedBy: [],
          },
          ...skill.reviews,
        ],
      };
    });
  }

  function isWithinEditWindow(review) {
    const createdTime = new Date(review.createdAt).getTime();
    return Date.now() - createdTime < EDIT_WINDOW_MS;
  }

  function editReview(skillId, reviewId, updates) {
    skills.value = skills.value.map((skill) => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        reviews: skill.reviews.map((review) => {
          if (review.id !== reviewId) return review;
          if (!isWithinEditWindow(review)) return review;
          if (review.author !== currentUser.value.name) return review;
          return { ...review, ...updates };
        }),
      };
    });
  }

  function deleteReview(skillId, reviewId) {
    const skill = skills.value.find((s) => s.id === skillId);
    if (!skill) return;
    const review = skill.reviews.find((r) => r.id === reviewId);
    if (!review) return;
    if (!isWithinEditWindow(review)) return;
    if (review.author !== currentUser.value.name) return;
    skills.value = skills.value.map((s) => {
      if (s.id !== skillId) return s;
      return {
        ...s,
        reviews: s.reviews.filter((r) => r.id !== reviewId),
      };
    });
  }

  function appealReview(skillId, reviewId) {
    skills.value = skills.value.map((skill) => {
      if (skill.id !== skillId) return skill;
      return {
        ...skill,
        reviews: skill.reviews.map((review) => {
          if (review.id !== reviewId) return review;
          if (review.appealedBy.includes(currentUser.value.name)) return review;
          return {
            ...review,
            appealCount: review.appealCount + 1,
            appealedBy: [...review.appealedBy, currentUser.value.name],
          };
        }),
      };
    });
  }

  function canEditReview(review) {
    if (review.author !== currentUser.value.name) return false;
    const createdTime = new Date(review.createdAt).getTime();
    return Date.now() - createdTime < EDIT_WINDOW_MS;
  }

  function canAppealReview(skill, review) {
    if (skill.ownerName !== currentUser.value.name) return false;
    if (review.author === currentUser.value.name) return false;
    return !review.appealedBy.includes(currentUser.value.name);
  }

  function resetFilters() {
    filters.value = { ...emptyFilters };
  }

  function resetSkills() {
    skills.value = resetStoredSkills();
    selectedSkillId.value = skills.value[0]?.id || '';
    resetFilters();
  }

  return {
    filters,
    filteredSkills,
    marketStats,
    rankings,
    selectedSkill,
    selectedSkillId,
    skills,
    currentUser,
    addReview,
    appealReview,
    canAppealReview,
    canEditReview,
    createSkill,
    deleteReview,
    editReview,
    isWithinEditWindow,
    resetFilters,
    resetSkills,
    selectSkill,
    updateStatus,
    APPEAL_THRESHOLD,
  };
}
