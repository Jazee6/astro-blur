import {defineHastPlugin} from "satteri";

/**
 * 为 GFM 任务列表生成的只读复选框补充无障碍名称（取所在列表项文本），
 * 避免无关联 <label> 触发无障碍告警。
 */
export const hastTaskList = defineHastPlugin({
    name: "hast-task-list",
    element: {
        filter: ["input"],
        visit(node, context) {
            if (node.properties.type !== "checkbox") return;
            if (
                node.properties.ariaLabel
                || node.properties.ariaLabelledBy
                || node.properties.title
            ) {
                return;
            }

            const parent = context.parent(node);
            if (!parent || parent.type !== "element") return;
            if (parent.tagName === "label") return;

            const labelText = context.textContent(parent).replace(/\s+/g, " ").trim();
            context.setProperty(node, "ariaLabel", labelText || "Task item");
        },
    },
});
