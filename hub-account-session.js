const currentUsers=new WeakMap();

export function setHubAccountUser(doc,user){
 if(user?.emailVerified)currentUsers.set(doc,user);
 else currentUsers.delete(doc);
}

export async function hubAccountToken(doc){
 const user=currentUsers.get(doc);
 return user?user.getIdToken():'';
}
