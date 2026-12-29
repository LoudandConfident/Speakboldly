function sbStudentBookAccess(data) {
  const versions = [
    'first-steps-v1', 'building-connections-v1', 'beyond-the-basics-v1', 'everyday-confidence-v1',
    'finding-your-voice-v1', 'expanding-horizons-v1', 'speak-with-confidence-v1', 'communicate-with-impact-v1',
    'advanced-expression-v1', 'master-your-voice-v1', 'language-without-limits-v1', 'beyond-fluency-v1'
  ];
  const index = versions.indexOf(data.book);
  if (index < 0) throw Error('Choose a valid Student Book.');
  const level = 'material:' + (index + 1);
  if (data.mode === 'instructor') {
    sbRequireClientConnection(data);
  } else {
    if (typeof sbHubRequireAssignedBook_ === 'function') sbHubRequireAssignedBook_(data, index + 1);
    const token = data.hubGrants && data.hubGrants[level];
    const enrolledGrant = typeof sbHubVerifiedGrant === 'function' && sbHubVerifiedGrant(level, token)?.enrollment;
    const enrolledFolder = typeof SB_ENROLLED_ACCESS_INSTALLED !== 'undefined' &&
      SB_ENROLLED_ACCESS_INSTALLED === true && typeof sbEnrolledAccessKey === 'function' &&
      sbEnrolledAccessKey(level) && sbHubAllowed(level, token);
    if (!enrolledGrant && !enrolledFolder) {
      throw Error('Sign in to the enrolled Level ' + (index + 1) + ' folder first.');
    }
  }
  const properties = PropertiesService.getScriptProperties();
  const contentKey = index === 0
    ? properties.getProperty('SB_FIRST_STEPS_V1_KEY')
    : JSON.parse(properties.getProperty('SB_SERIES_BOOK_KEYS_V1') || '{}')[data.book];
  if (!contentKey || !/^[A-Za-z0-9+/]{43}=$/.test(contentKey)) return response({ok:true,available:false});
  return response(data.checkOnly === true ? {ok:true,available:true} : {ok:true,available:true,contentKey});
}
