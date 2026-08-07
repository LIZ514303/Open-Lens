import {Plugin} from "obsidian";
import {StorageManager} from "./storage";
export interface FileActivity {


path:string;


openCount:number;


editCount?:number;


totalActiveTime:number;


lastOpened:number;


lastEdited?:number;


created:number;

reviewCount?:number;

lastReviewed?:number;

memoryStrength?:number;


}



export interface ActivityDatabase {

    


[path:string]:
FileActivity;


}



export class AnalyticsStore{


plugin:Plugin;


data:ActivityDatabase={};

storage: StorageManager;





constructor(
plugin:Plugin,
storage:StorageManager
){

this.plugin=plugin;
this.storage=storage;

}



async load(){


const saved =
this.storage.getData();


this.data =
saved?.notes
??
{};


}



async save(){


await this.plugin.saveData({

analytics:
this.data

});


}



async update(
path:string,
changes:Partial<FileActivity>
){


const old =
this.data[path]
||
{

path,

openCount:0,

editCount:0,

totalActiveTime:0,

lastOpened:0,

lastEdited:0,

created:Date.now(),

reviewCount:0,

lastReviewed:0,

memoryStrength:0


};



this.data[path]={
...old,
...changes
};



await this.save();




}







}