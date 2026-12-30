// Editorial copyedits apply only while the source still contains the submitted wording.
const correctedReview = {
 id: '29902ef6-728d-41a0-b012-cee49958b10d',
 original: 'I love Mira because she is very fleixbul and she is very helpful she helped me and in the sessions I can a read and answer the question and I can now a create a sintce',
 message: 'I love Mira because she’s very flexible and helpful. In our sessions, she’s helped me practise reading and answering questions. I can now write a sentence.',
};

export function applyReviewCopyedit(review) {
 return review?.id === correctedReview.id && review.message === correctedReview.original
  ? {...review,message:correctedReview.message}
  : review;
}
