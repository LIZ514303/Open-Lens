export interface NoteActivity {
	path: string;

	openCount: number;

	totalActiveTime: number;

	lastOpened: number;

	created: number;

    reviewCount?:number;

    lastReviewed?:number;

    memoryStrength?:number;

    
}


export interface AnalyticsData {

	notes: Record<string, NoteActivity>;

}

export interface AnalyticsSettings {

	trackingEnabled:boolean;

	trackedFolders:string[];

	trackReadingTime:boolean;

    activityData: Record<string, any>;

}


