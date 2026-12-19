export function isRetiredCourseMaterial(item){
 const title=String(item.title||'');
 return /\[SB-folder:kids\]/i.test(title)||/\blet[\s_-]+(?:the[\s_-]+)?kids[\s_-]+speak\b/i.test(title);
}
