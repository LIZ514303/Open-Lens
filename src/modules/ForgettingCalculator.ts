import {
    FileActivity
}
from "./AnalyticsStore";



export interface ForgettingItem {


    title:string;


    path:string;



    /**
     * 遗忘风险
     *
     * 0-100
     *
     * 越高表示越容易遗忘
     */
    forgettingScore:number;



    /**
     * 最近一次复习时间
     */
    lastReviewed:number;



    /**
     * 最近打开时间
     */
    lastOpened:number;



    /**
     * 打开次数
     */
    openCount:number;



    /**
     * 总停留时间
     *
     * 秒
     */
    stayTime:number;



    /**
     * 距离上次复习多少天
     */
    daysSinceReview:number;



    /**
     * 当前记忆强度
     */
    memoryStrength:number;



    /**
     * 有效复习次数
     */
    reviewCount:number;



    /**
     * 兼容 Heatmap 的 mastery 字段
     */
    mastery:number;



}



export class ForgettingCalculator {



    /**
     *
     * 根据行为数据计算遗忘风险
     *
     */
    calculate(
        activities:FileActivity[]
    ):ForgettingItem[]{



        return activities.map(
            activity=>{


                const now =
                Date.now();



                /**
                 *
                 * 最近一次有效学习时间
                 *
                 * 优先:
                 *
                 * lastReviewed
                 *
                 * 其次:
                 *
                 * lastOpened
                 *
                 */
                const lastReviewed =
                activity.lastReviewed
                ??
                activity.lastOpened
                ??
                activity.created;



                const daysSinceReview =
                Math.max(
                    0,
                    (
                        now-lastReviewed
                    )
                    /
                    86400000
                );



                /**
                 *
                 * 计算记忆强度
                 *
                 * 来源:
                 *
                 * 打开次数
                 * 阅读时间
                 * 有效复习次数
                 *
                 */


                const openStrength =
                Math.min(
                    activity.openCount * 0.2,
                    5
                );



                const timeStrength =
                Math.min(
                    (
                        activity.totalActiveTime
                        /
                        3600
                    )
                    *
                    0.5,
                    10
                );



                const reviewStrength =
                Math.min(
                    (
                        activity.reviewCount
                        ??
                        0
                    )
                    *
                    2,
                    20
                );



                /**
                 *
                 * 最终记忆强度
                 *
                 * 范围:
                 *
                 * 1-30
                 *
                 */


                const memoryStrength =
                Math.min(
                    1
                    +
                    openStrength
                    +
                    timeStrength
                    +
                    reviewStrength,
                    30
                );



                /**
                 *
                 * 艾宾浩斯遗忘曲线参数
                 *
                 * S越大
                 *
                 * 遗忘越慢
                 *
                 */


                const decayConstant =
                this.calculateDecayConstant(
                    memoryStrength
                );



                /**
                 *
                 * 当前记忆保留率
                 *
                 * R=e^(-t/S)
                 *
                 */


                const retention =
                Math.exp(
                    -
                    daysSinceReview
                    /
                    decayConstant
                );



                /**
                 *
                 * 转换为遗忘风险
                 *
                 */


                let forgettingScore =
                (
                    1-retention
                )
                *
                100;



                /**
                 *
                 * 长期未接触额外风险
                 *
                 */


                if(
                    daysSinceReview
                    >
                    180
                ){

                    forgettingScore +=10;

                }



                forgettingScore =
                Math.max(
                    0,
                    Math.min(
                        100,
                        forgettingScore
                    )
                );



                return {


                    title:
                    activity.path
                    .split("/")
                    .pop()
                    ??
                    activity.path,



                    path:
                    activity.path,



                    forgettingScore:
                    Math.round(
                        forgettingScore
                    ),



                    lastReviewed,



                    lastOpened:
                    activity.lastOpened,



                    openCount:
                    activity.openCount,



                    stayTime:
                    activity.totalActiveTime,



                    daysSinceReview:
                    Number(
                        daysSinceReview.toFixed(1)
                    ),



                    memoryStrength:
                    Number(
                        memoryStrength.toFixed(1)
                    ),



                    reviewCount:
                    activity.reviewCount
                    ??
                    0,



                    mastery:0


                };


            }
        )

        .sort(
            (a,b)=>
            b.forgettingScore
            -
            a.forgettingScore
        );



    }




    /**
     *
     * 根据记忆强度计算遗忘速度
     *
     *
     * 基础:
     *
     * S=7天
     *
     * 强度越高越慢
     *
     */


    private calculateDecayConstant(
        memoryStrength:number
    ){


        return Math.max(
            7,
            memoryStrength * 3
        );


    }



}