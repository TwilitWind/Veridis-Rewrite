/** 清理诊断的中文格式化：时间、标题、摘要表与可复制文本。 */

export const emptyDiagnosticsText = '暂无深度清理诊断记录。';

const diagnosticOutcomeLabels = {
    failed: '失败',
    success: '成功',
    succeeded: '成功',
    skipped: '已跳过',
};

const diagnosticClockFormatter = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
});

export function formatDiagnosticTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return diagnosticClockFormatter.format(date).replace(/\//g, '-');
}

export function diagnosticTitle(base, record) {
    const time = record?.endedAt ? formatDiagnosticTime(record.endedAt) : '';
    return time ? `${base}（${time}）` : base;
}

export function diagnosticSummaryRows(record) {
    const summary = record?.summary || {};
    const rows = [
        ['时间', formatDiagnosticTime(record?.endedAt)],
        ['时长', Number.isFinite(record?.durationMs) ? `${record.durationMs} 毫秒` : '—'],
        ['处理模式', record?.mode?.processingMode || '—'],
        ['终止阶段', record?.terminalStage || '—'],
        ['结果', diagnosticOutcomeLabels[record?.outcome] || record?.outcome || '—'],
    ];
    if (record?.failureCode) rows.push(['失败代码', record.failureCode]);
    rows.push(
        ['扫描项', summary.scannedItemCount ?? '—'],
        ['受影响项', summary.affectedItemCount ?? '—'],
        ['已应用项', summary.appliedItemCount ?? '—'],
        ['失败项', summary.failedItemCount ?? '—'],
    );
    if (Object.hasOwn(summary, 'failedAiRequestCount')) {
        rows.push(['AI 请求失败', summary.failedAiRequestCount]);
    }
    return rows;
}

export function formatDeepCleanDiagnosticsText(titles) {
    const lines = [];
    for (const [title, record] of titles) {
        lines.push(title);
        if (!record) {
            lines.push('    暂无记录');
        } else {
            lines.push(...diagnosticSummaryRows(record).map(([label, value]) => `    ${label}：${value}`));
        }
        lines.push('');
    }
    return lines.join('\n').trimEnd() || emptyDiagnosticsText;
}
