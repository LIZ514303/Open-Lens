export interface AnalyticsData {

    // 总文件数量
    totalFiles: number;

    // 知识数量
    knowledgeCount: number;

    // 最近更新数量
    recentUpdates: number;

    // 掌握程度
    mastery: {
        level1: number;
        level2: number;
        level3: number;
        level4: number;
        level5: number;
    };

    // 复习情况
    review: {
        total: number;
        needReview: number;
    };

    lastUpdated: number;

    activity:
KnowledgeActivity[];



trend:
LearningPoint[];

}

export interface KnowledgeActivity {


    title:string;


    path:string;


    /**
     * 综合排序分
     */
    score:number;
    


    /**
     * 用户打开次数
     */
    openCount:number;



    /**
     * 编辑次数
     */
    editCount:number;



    /**
     * 累计停留时间(ms)
     */
    stayTime:number;



    /**
     * 最近编辑时间
     */
    lastModified:number;

    

}

export interface LearningPoint{


date:string;


created:number;


modified:number;


}

