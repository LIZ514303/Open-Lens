import { Vault, TFile } from "obsidian";
import {KnowledgeActivity} from "./analytics";
import {ForgettingCalculator,ForgettingItem} from "./ForgettingCalculator";
export class AnalyticsManager {


private vault:Vault;

private plugin:any;

private forgettingCalculator!:
ForgettingCalculator;

constructor(
vault:Vault,
plugin:any
){

this.vault=vault;

this.plugin=plugin;

this.forgettingCalculator =
new ForgettingCalculator();
}

getScopeFiles():TFile[]{


const vault =
this.plugin.app.vault;



// 整个库

if(
this.plugin.settings.analyticsScope==="vault"
){

return vault
.getMarkdownFiles();

}



// 自定义路径

const paths =
this.plugin.settings.analyticsPaths;

const files =
vault.getMarkdownFiles();

const matched =
files.filter(
(file:TFile)=>{

return paths.some(
(path:string)=>{


return (
file.path===path
||
file.path.startsWith(
path+"/"
)

);


});


});

return matched;
}

async collect(){


if(this.plugin.settings.analyticsCache){

return this.plugin.settings.analyticsCache;

}


return await this.refresh();


}





async refresh(){


const scopeFiles=
this.getScopeFiles();



let mastery={

level1:0,
level2:0,
level3:0,
level4:0,
level5:0

};



let knowledgeCount=0;



for(
const file of scopeFiles
){


if(
file.path.startsWith(
"01 Knowledge"
)
){


knowledgeCount++;


const content =
await this.vault.read(file);



const result =
content.match(
/mastery:\s*(\d)/
);



if(result){

const level =
Number(result[1]);


mastery[
`level${level}` as keyof typeof mastery
]++;

}


}


}



const data={


totalFiles:
scopeFiles.length,


knowledgeCount,


recentUpdates:
scopeFiles.filter(
(f:TFile)=>
Date.now()
-
f.stat.mtime
<
7*24*60*60*1000
).length,


mastery,


review:{
total:0,
needReview:0
},


lastUpdated:
Date.now()


};



this.plugin.settings.analyticsCache=data;



await this.plugin.saveSettings();



return data;


}

async getActivity(
    files:TFile[]
)
:
Promise<KnowledgeActivity[]>{



const result:
KnowledgeActivity[]
=[];



for(
const file of files
){


const content =
await this.vault.read(file);


const noteData =
this.plugin.storage
.getData()
.notes[file.path]
??
{
openCount:0,
totalActiveTime:0,
lastOpened:0
};


const activity = {

openCount:
noteData.openCount ?? 0,

editCount:0,

stayTime:
(noteData.totalActiveTime ?? 0)
*1000,

lastOpen:
noteData.lastOpened ?? 0,

lastEdit:0

};


const openCount =
activity.openCount;


const editCount =
activity.editCount;


const stayTime =
activity.stayTime;




const now =
Date.now();

const daysSinceOpen =
activity.lastOpen
?
(now-activity.lastOpen)
/
86400000
:
999;

const daysSinceEdit =
activity.lastEdit
?
(now-activity.lastEdit)
/
86400000
:
999;




const openScore =
activity.openCount *
Math.exp(
-daysSinceOpen/60
);



const editScore =
activity.editCount *
Math.exp(
-daysSinceEdit/45
);



const stayScore =
(activity.stayTime/3600000)
*
0.5;



const score =

openScore*0.4

+

editScore*0.35

+

stayScore*0.15

+

Math.max(
0,
100-daysSinceOpen
)*0.1;


result.push({

title:file.basename,

path:file.path,

score,

openCount,

editCount,

stayTime,

lastModified:file.stat.mtime


});


}



return result;


}

async getForgettingData(
files:TFile[]
):
Promise<ForgettingItem[]>{


const activities:any[]=[];



const data =
this.plugin.storage
.getData();



for(
const file of files
){


const noteData =
data.notes[file.path]
??
{

path:file.path,

openCount:0,

totalActiveTime:0,

lastOpened:0,

created:file.stat.ctime

};



activities.push({

path:file.path,


openCount:
noteData.openCount
??
0,


totalActiveTime:
noteData.totalActiveTime
??
0,


lastOpened:
noteData.lastOpened
??
0,


created:
noteData.created
??
file.stat.ctime,


reviewCount:
noteData.reviewCount
??
0,


lastReviewed:
noteData.lastReviewed
??
0,


memoryStrength:
noteData.memoryStrength
??
0

});


}



return this.forgettingCalculator
.calculate(
activities
);


}

}

