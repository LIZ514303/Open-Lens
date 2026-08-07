import {
App,
TFile,
TFolder
} from "obsidian";


export class ScopeResolver {


app:App;


constructor(
app:App
){

this.app=app;

}



/**
 * 根据路径获取文件
 */
resolve(
scope:string|string[]
):TFile[]{


const files =
this.app.vault
.getMarkdownFiles();



if(
scope==="vault"
){

return files;

}



const scopes =
Array.isArray(scope)
?
scope
:
[scope];



return files.filter(
file=>{


return scopes.some(
path=>{


// 文件匹配

if(
file.path===path
){

return true;

}



// 文件夹匹配

if(
file.path
.startsWith(
path+"/"
)
){

return true;

}


return false;


}
);


}
);


}


}