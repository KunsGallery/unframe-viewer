import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateLiveResponses,
  getLiveSessionAdminPath,
  getLiveSessionJoinPath,
  getLiveSessionScreenPath,
  isValidLiveSessionCode,
  normalizeLiveActivityRecord,
  normalizeLiveSessionCode,
  normalizeLiveSessionRecord,
} from '../src/features/live-session/liveSessionModel.js';

test('session codes are normalized for routes and Firestore document ids', () => {
  assert.equal(normalizeLiveSessionCode(' ab-12 cd '), 'AB12CD');
  assert.equal(isValidLiveSessionCode('AB12'), true);
  assert.equal(isValidLiveSessionCode('A12'), false);
  assert.equal(getLiveSessionJoinPath('ab12cd'), '/join/AB12CD');
  assert.equal(getLiveSessionAdminPath('ab12cd'), '/admin/live/AB12CD');
  assert.equal(getLiveSessionScreenPath('ab12cd'), '/screen/AB12CD');
});
test('session and activity records receive safe defaults', () => {
  assert.deepEqual(
    normalizeLiveSessionRecord({ code: 'talk01', title: '  여름 살롱  ', status: 'unknown' }, 'TALK01'),
    {
      id: 'TALK01',
      code: 'TALK01',
      title: '여름 살롱',
      description: '',
      status: 'draft',
      currentActivityId: '',
      showResults: false,
      theme: 'gallery',
      sourceOpenCallEventId: '',
      createdAt: null,
      updatedAt: null,
    },
  );

  const activity = normalizeLiveActivityRecord(
    {
      type: 'single-choice',
      prompt: '  오늘의 기분은? ',
      options: [' 호기심 ', '', ' 기대 '],
      order: '2',
    },
    'activity-1',
  );
  assert.equal(activity.prompt, '오늘의 기분은?');
  assert.deepEqual(activity.options, ['호기심', '기대']);
  assert.equal(activity.order, 2);
  assert.equal(activity.status, 'waiting');
});

test('response aggregation counts choices and exposes only approved text', () => {
  const choiceActivity = { id: 'poll', options: ['A', 'B', 'C'] };
  const choiceResult = aggregateLiveResponses(choiceActivity, [
    { id: '1', activityId: 'poll', choiceIndex: 0, isHidden: false },
    { id: '2', activityId: 'poll', choiceIndex: 1, isHidden: false },
    { id: '3', activityId: 'poll', choiceIndex: 1, isHidden: false },
    { id: '4', activityId: 'poll', choiceIndex: 2, isHidden: true },
    { id: '5', activityId: 'other', choiceIndex: 0, isHidden: false },
  ]);
  assert.equal(choiceResult.total, 3);
  assert.deepEqual(choiceResult.choiceCounts, [1, 2, 0]);

  const textActivity = { id: 'text', options: [] };
  const textResult = aggregateLiveResponses(textActivity, [
    { id: 'old', activityId: 'text', text: '공개 답변', moderationStatus: 'approved', createdAt: '2026-08-01T00:00:00.000Z' },
    { id: 'new', activityId: 'text', text: '새 공개 답변', moderationStatus: 'approved', createdAt: '2026-08-02T00:00:00.000Z' },
    { id: 'pending', activityId: 'text', text: '검토 중', moderationStatus: 'pending' },
    { id: 'hidden', activityId: 'text', text: '숨김', moderationStatus: 'approved', isHidden: true },
  ]);
  assert.equal(textResult.total, 3);
  assert.deepEqual(textResult.approvedTextResponses.map((response) => response.id), ['new', 'old']);
});
