<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { statusOptions } from '../data/options';
import { getAverageRating, getPositiveRate, getReputationScore, getStatusLabel, APPEAL_THRESHOLD } from '../utils/skillMetrics';

const props = defineProps({
  skill: {
    type: Object,
    default: null,
  },
  currentUser: {
    type: Object,
    default: () => ({ name: '' }),
  },
  canEditReview: {
    type: Function,
    default: () => false,
  },
  canAppealReview: {
    type: Function,
    default: () => false,
  },
  isWithinEditWindow: {
    type: Function,
    default: () => true,
  },
});

const emit = defineEmits(['update-status', 'add-review', 'edit-review', 'delete-review', 'appeal-review']);

const reviewForm = reactive({
  author: '',
  rating: 5,
  text: '',
});

const editingReviewId = ref(null);
const editForm = reactive({
  rating: 5,
  text: '',
});

const now = ref(Date.now());
let timer = null;

watch(now, () => {
  if (!editingReviewId.value || !props.skill) return;
  const review = props.skill.reviews.find((r) => r.id === editingReviewId.value);
  if (review && !props.isWithinEditWindow(review)) {
    editingReviewId.value = null;
  }
});

onMounted(() => {
  timer = setInterval(() => {
    now.value = Date.now();
  }, 30000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const averageRating = computed(() => (props.skill ? getAverageRating(props.skill.reviews) : 0));
const positiveRate = computed(() => (props.skill ? getPositiveRate(props.skill.reviews) : 0));
const reputation = computed(() => (props.skill ? getReputationScore(props.skill) : 0));

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toISOString().slice(0, 10);
}

function getTimeRemaining(review) {
  const createdTime = new Date(review.createdAt).getTime();
  const elapsed = now.value - createdTime;
  const remaining = 60 * 60 * 1000 - elapsed;
  if (remaining <= 0) return '';
  const minutes = Math.floor(remaining / 60000);
  if (minutes < 1) return '不到 1 分钟';
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours} 小时 ${mins} 分钟` : `${hours} 小时`;
}

function isReviewAppealed(review) {
  return review.appealCount > 0;
}

function isReviewSuppressed(review) {
  return (review.appealCount || 0) >= APPEAL_THRESHOLD;
}

function submitReview() {
  if (!props.skill) return;
  emit('add-review', props.skill.id, { ...reviewForm, rating: Number(reviewForm.rating) });
  reviewForm.author = '';
  reviewForm.rating = 5;
  reviewForm.text = '';
}

function startEdit(review) {
  editingReviewId.value = review.id;
  editForm.rating = review.rating;
  editForm.text = review.text;
}

function cancelEdit() {
  editingReviewId.value = null;
  editForm.rating = 5;
  editForm.text = '';
}

function submitEdit(reviewId) {
  if (!props.skill) return;
  const review = props.skill.reviews.find((r) => r.id === reviewId);
  if (!review || !props.isWithinEditWindow(review)) {
    cancelEdit();
    return;
  }
  emit('edit-review', props.skill.id, reviewId, {
    rating: Number(editForm.rating),
    text: editForm.text,
  });
  cancelEdit();
}

function handleDelete(reviewId) {
  if (!props.skill) return;
  const review = props.skill.reviews.find((r) => r.id === reviewId);
  if (!review || !props.isWithinEditWindow(review)) return;
  if (confirm('确定要删除这条评价吗？')) {
    emit('delete-review', props.skill.id, reviewId);
  }
}

function handleAppeal(reviewId) {
  if (!props.skill) return;
  if (confirm('确定要申诉这条评价吗？')) {
    emit('appeal-review', props.skill.id, reviewId);
  }
}
</script>

<template>
  <section class="panel detail-panel">
    <div v-if="!skill" class="empty-state">选择一个技能查看详情。</div>

    <template v-else>
      <div class="detail-header">
        <div>
          <p class="eyebrow">{{ skill.category }} · {{ skill.area }}</p>
          <h2>{{ skill.title }}</h2>
          <p class="muted">发布人：{{ skill.ownerName }}</p>
        </div>
        <span class="status-chip large" :class="skill.status">{{ getStatusLabel(skill.status, statusOptions) }}</span>
      </div>

      <div class="metric-row">
        <span><strong>{{ reputation }}</strong>信誉分</span>
        <span><strong>{{ skill.completedCount }}</strong>完成次数</span>
        <span><strong>{{ averageRating || '暂无' }}</strong>平均评分</span>
        <span><strong>{{ positiveRate }}%</strong>好评率</span>
      </div>

      <dl class="detail-list">
        <div>
          <dt>技能描述</dt>
          <dd>{{ skill.description }}</dd>
        </div>
        <div>
          <dt>希望学习</dt>
          <dd>{{ skill.wantedSkill }}</dd>
        </div>
        <div>
          <dt>可交换时段</dt>
          <dd>{{ skill.schedule }}</dd>
        </div>
        <div>
          <dt>联系方式</dt>
          <dd>{{ skill.contact }}</dd>
        </div>
      </dl>

      <div class="status-control">
        <label for="status-select">交换状态</label>
        <select id="status-select" :value="skill.status" @change="$emit('update-status', skill.id, $event.target.value)">
          <option v-for="status in statusOptions" :key="status.value" :value="status.value">{{ status.label }}</option>
        </select>
      </div>

      <div class="reviews-block">
        <div class="section-heading compact">
          <p class="eyebrow">互评记录</p>
          <h3>完成后评价</h3>
        </div>

        <form class="review-form" @submit.prevent="submitReview">
          <input v-model.trim="reviewForm.author" required maxlength="16" placeholder="你的称呼" />
          <select v-model="reviewForm.rating" required>
            <option v-for="rating in [5, 4, 3, 2, 1]" :key="rating" :value="rating">{{ rating }} 星</option>
          </select>
          <input v-model.trim="reviewForm.text" required maxlength="80" placeholder="写下本次交换体验" />
          <button class="secondary-button" type="submit">提交评价</button>
        </form>

        <ul class="review-list">
          <li v-for="review in skill.reviews" :key="review.id" :class="{ 'review-suppressed': isReviewSuppressed(review) }">
            <template v-if="editingReviewId === review.id">
              <form class="review-edit-form" @submit.prevent="submitEdit(review.id)">
                <select v-model="editForm.rating" required>
                  <option v-for="rating in [5, 4, 3, 2, 1]" :key="rating" :value="rating">{{ rating }} 星</option>
                </select>
                <input v-model.trim="editForm.text" required maxlength="80" />
                <div class="review-edit-actions">
                  <button class="secondary-button" type="submit">保存</button>
                  <button class="ghost-button" type="button" @click="cancelEdit">取消</button>
                </div>
              </form>
            </template>
            <template v-else>
              <div>
                <div class="review-header-left">
                  <strong>{{ review.author }}</strong>
                  <span>{{ formatDate(review.createdAt) }}</span>
                  <span v-if="isReviewAppealed(review)" class="appeal-tag">已申诉 ({{ review.appealCount }})</span>
                  <span v-if="isReviewSuppressed(review)" class="suppressed-tag">不计入评分</span>
                </div>
                <div class="review-actions">
                  <template v-if="canEditReview(review)">
                    <span class="time-remaining">{{ getTimeRemaining(review) }}后不可编辑</span>
                    <button class="link-button" type="button" @click="startEdit(review)">编辑</button>
                    <button class="link-button danger" type="button" @click="handleDelete(review.id)">删除</button>
                  </template>
                  <template v-else-if="canAppealReview(skill, review)">
                    <button class="link-button" type="button" @click="handleAppeal(review.id)">申诉</button>
                  </template>
                </div>
              </div>
              <p>{{ '★'.repeat(review.rating) }}{{ '☆'.repeat(5 - review.rating) }} · {{ review.text }}</p>
            </template>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>
