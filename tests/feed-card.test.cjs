const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const {test}=require('node:test');
const src=ts.transpileModule(fs.readFileSync('app/(student)/student/_components/student-post-transfer.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('module','exports',src)(mod,mod.exports);
const {buildStudentFeedItem,buildStudentPostSnapshot}=mod.exports;
const item={id:'post',author:'Author',authorId:'author',authorHandle:'@author',authorImageUrl:null,authorProfileHref:'/student/user-profile/author',authorVerified:true,subscriptionBadge:true,badge:'Notes',category:'Notes',code:'DTS303',comments:'1.2K',description:'Body',departmentInitials:'AU',departmentTone:'blue',departmentName:'Computing',levelLabel:'300',universityName:'University',fileSize:'1 MB',fileUrl:'/file.pdf',href:'/student/post/post',isPdf:true,likes:'8',viewerLiked:true,viewerBookmarked:true,meta:'Computing',pages:'1 page',previewHref:'/student/resource/post',previewTitle:'file.pdf',previewBody:'Body',previewPages:[{imageUrl:'/page.jpg',width:210,height:297,pageNumber:1}],thumbnailUrl:'/thumb.jpg',reposts:'0',time:'1h',title:'Notes',views:'12',kind:'RESOURCE'};
const viewer={userId:'me',imageUrl:null,initials:'ME'};
test('feed to post and back preserves previews, credentials, and viewer actions',()=>{
 const post=buildStudentPostSnapshot({item,viewer});assert.equal(post.commentCount,1200);const result=buildStudentFeedItem(post);
 for(const key of ['subscriptionBadge','previewPages','fileUrl','thumbnailUrl','viewerLiked','viewerBookmarked','departmentName','levelLabel','universityName','previewHref','kind'])assert.deepEqual(result[key],item[key],key);
});
test('poll votes and quiz answer feedback survive opening the detail card',()=>{
 for(const kind of ['POLL','QUIZ']){const social={...item,kind,pollOptions:[{id:'a',text:'A',voteCount:3}],viewerPollVoteOptionId:'a',quizOptions:[{id:'b',text:'B',answerCount:2}],viewerQuizAnswer:{optionId:'b',correctOptionId:'a',isCorrect:false}};const result=buildStudentFeedItem(buildStudentPostSnapshot({item:social,viewer}));for(const key of ['kind','pollOptions','viewerPollVoteOptionId','quizOptions','viewerQuizAnswer'])assert.deepEqual(result[key],social[key],key);}
});
