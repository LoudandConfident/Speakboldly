import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';

export async function sendFinalReportWithAttachments(clientId,pdfBase64,additionalAttachments,requestId,request=sheetLibraryRequest){
 const routing=await request('emailRoutingSettings',{kind:'final'});
 if(routing.version!=='domain-email-2026-10-24'||routing.routes?.final?.from?.toLowerCase()!=='noreply@speakboldly.space'||routing.finalReportAttachments!==true){
  throw new Error('Attachments need the updated Clients Apps Script deployment. No email was sent.');
 }
 return request('sendClientEmail',{clientId,kind:'final',pdfBase64,additionalAttachments,requestId});
}
