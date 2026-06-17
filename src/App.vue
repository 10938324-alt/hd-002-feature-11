<script setup>
import Leaderboard from './components/Leaderboard.vue';
import MarketHeader from './components/MarketHeader.vue';
import SkillDetail from './components/SkillDetail.vue';
import SkillFilters from './components/SkillFilters.vue';
import SkillForm from './components/SkillForm.vue';
import SkillList from './components/SkillList.vue';
import { useSkillMarket } from './composables/useSkillMarket';

const {
  filters,
  filteredSkills,
  marketStats,
  rankings,
  selectedSkill,
  selectedSkillId,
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
} = useSkillMarket();

function handleEditReview(skillId, reviewId, updates) {
  editReview(skillId, reviewId, updates);
}

function handleDeleteReview(skillId, reviewId) {
  deleteReview(skillId, reviewId);
}

function handleAppealReview(skillId, reviewId) {
  appealReview(skillId, reviewId);
}
</script>

<template>
  <main class="app-shell">
    <MarketHeader :stats="marketStats" v-model:current-user="currentUser" @reset-data="resetSkills" />

    <section class="workspace">
      <aside class="sidebar">
        <SkillForm @submit-skill="createSkill" />
        <Leaderboard :rankings="rankings" />
      </aside>

      <section class="market-column">
        <SkillFilters v-model:filters="filters" @reset="resetFilters" />
        <div class="content-grid">
          <SkillList :skills="filteredSkills" :selected-id="selectedSkillId" @select-skill="selectSkill" />
          <SkillDetail
            :skill="selectedSkill"
            :current-user="currentUser"
            :can-edit-review="canEditReview"
            :can-appeal-review="canAppealReview"
            :is-within-edit-window="isWithinEditWindow"
            @update-status="updateStatus"
            @add-review="addReview"
            @edit-review="handleEditReview"
            @delete-review="handleDeleteReview"
            @appeal-review="handleAppealReview"
          />
        </div>
      </section>
    </section>
  </main>
</template>
