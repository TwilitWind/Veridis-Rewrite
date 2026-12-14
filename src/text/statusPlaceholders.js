// MVU（mvu 提示词模板）注入的状态占位符：消息数据，不是正文，也不是用户手改。
// 生成完毕后宿主把它写进 mes，若参与对比或手改计数就会冒出一条「删掉为空」的手改项。
// 与变量更新块、原生思维链一样，属于「非正文载荷」；区间映射回原文，不影响撤回定位。

const MVU_STATUS_PLACEHOLDER_LITERAL = '<StatusPlaceHolderImpl/>';

export function collectStatusPlaceholderRanges(text) {
    const source = String(text ?? '');
    const ranges = [];
    let start = source.indexOf(MVU_STATUS_PLACEHOLDER_LITERAL);
    while (start >= 0) {
        ranges.push({ start, end: start + MVU_STATUS_PLACEHOLDER_LITERAL.length });
        start = source.indexOf(MVU_STATUS_PLACEHOLDER_LITERAL, start + MVU_STATUS_PLACEHOLDER_LITERAL.length);
    }
    return ranges;
}

export function omitStatusPlaceholders(text) {
    return String(text ?? '').split(MVU_STATUS_PLACEHOLDER_LITERAL).join('');
}
