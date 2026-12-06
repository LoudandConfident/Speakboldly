function sbStudentBookAccess(data) {
  if (data.book !== 'first-steps-v1') throw Error('Choose a valid Student Book.');
  const level = 'material:1';
  const grant = typeof sbHubVerifiedGrant === 'function'
    ? sbHubVerifiedGrant(level, data.hubGrants && data.hubGrants[level])
    : null;
  if (!grant || !grant.enrollment) throw Error('Sign in to the enrolled Level 1 folder first.');
  const contentKey = PropertiesService.getScriptProperties().getProperty('SB_FIRST_STEPS_V1_KEY');
  if (!contentKey || !/^[A-Za-z0-9+/]{43}=$/.test(contentKey)) return response({ok:true,available:false});
  return response(data.checkOnly === true ? {ok:true,available:true} : {ok:true,available:true,contentKey});
}
