const currentUsers=new WeakMap();

export function setHubAccountUser(doc,user,endpoint){
 if(user?.emailVerified)currentUsers.set(doc,{user,endpoint});
 else currentUsers.delete(doc);
}

export async function hubAccountToken(doc){
 const user=currentUsers.get(doc)?.user;
 return user?user.getIdToken():'';
}

export function hubAccountSession(doc){
 return currentUsers.get(doc);
}
