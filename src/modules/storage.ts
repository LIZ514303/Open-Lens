import { Plugin } from "obsidian";

import { AnalyticsData } from "../types";

export class StorageManager {

	private plugin: Plugin;

	private data: AnalyticsData;


	constructor(plugin: Plugin){

		this.plugin = plugin;

		this.data = {
			notes:{}
		};

	}


	async load(){


	const savedData = await this.plugin.loadData();
 

	if(savedData){

		this.data = savedData;

        Object.values(
this.data.notes
)
.forEach(
(note:any)=>{


note.reviewCount =
note.reviewCount
??
0;



note.lastReviewed =
note.lastReviewed
??
0;



note.memoryStrength =
note.memoryStrength
??
0;



}
);


await this.save();

	}
	else{

		await this.save();

	}

}



	async save(){
        console.log("Saving analytics data");

		await this.plugin.saveData(this.data);

	}



	getData(){

		return this.data;

	}



	async updateNote(path:string){

		if(!this.data.notes[path]){


			this.data.notes[path] = {

				path:path,

				openCount:0,

				totalActiveTime:0,

				lastOpened:Date.now(),

				created:Date.now(),
                
                reviewCount:0,
                lastReviewed:0,
                memoryStrength:0

			};

		}


		await this.save();

	}



}