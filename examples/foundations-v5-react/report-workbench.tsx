import {CompletionPresentation} from './completion-presentation';
import * as React from 'react';
import { ButtonGroup, ClickableCard } from '@coffeehc/xui-react/action-group';
import { Button } from '@coffeehc/xui-react/button';
import { DateInput, DateRangeInput, TimeInput, type DateRangeValue } from '@coffeehc/xui-react/date-fields';
import { MetadataList, Typography } from '@coffeehc/xui-react/display';
import { BottomSheet } from '@coffeehc/xui-react/bottom-sheet';
import { List, OverflowList } from '@coffeehc/xui-react/lists';
import { Outline, TopNav } from '@coffeehc/xui-react/document-nav';
import { Lightbox, AspectRatio, Overlay, Thumbnail } from '@coffeehc/xui-react/media-viewer';
import { Resizable } from '@coffeehc/xui-react/panels';
import { HoverCard, InfoTip } from '@coffeehc/xui-react/preview';
import { Blockquote, Citation, Indicator } from '@coffeehc/xui-react/reading';
import { ComplexSelector } from '@coffeehc/xui-react/selector';
import { Timestamp, Timer } from '@coffeehc/xui-react/time-display';
import { TreeList, type TreeListNode } from '@coffeehc/xui-react/tree-list';
import { Container, Grid, PageHeader, Section, Stack, Toolbar } from '@coffeehc/xui-react/layout';

const reportSections = [
  { id: 'overview', label: '执行摘要' },
  { id: 'filters', label: '查询条件' },
  { id: 'performance', label: '区域表现' },
  { id: 'evidence', label: '审阅资料' },
  { id: 'activity', label: '更新记录' },
];

const regions = [
  { id: 'all', label: '全部区域' },
  { id: 'east', label: '华东区' },
  { id: 'north', label: '华北区' },
  { id: 'south', label: '华南区' },
];

const regionTree = [
  { id: 'china', label: '中国地区', children: regions.slice(1) },
] satisfies TreeListNode[];

const snapshots = [
  { id: 'snapshot-1', label: '周度经营快照 · 11 月第 2 周' },
  { id: 'snapshot-2', label: '区域回款核对 · 11 月 13 日' },
  { id: 'snapshot-3', label: '新品转化观察 · 11 月 12 日' },
  { id: 'snapshot-4', label: '续约风险清单 · 11 月 11 日' },
  { id: 'snapshot-5', label: '渠道成本复盘 · 11 月 10 日' },
  { id: 'snapshot-6', label: '月度目标进度 · 11 月 9 日' },
];

const media = [
  {
    id: 'chart',
    alt: '华东区营收趋势图',
    src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"%3E%3Crect width="800" height="600" fill="%23e7eef9"/%3E%3Cpath d="M80 470 230 350 360 390 520 190 710 110" fill="none" stroke="%23345f9b" stroke-width="18"/%3E%3C/svg%3E',
  },
  {
    id: 'map',
    alt: '区域回款分布图',
    src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"%3E%3Crect width="800" height="600" fill="%23edf3e9"/%3E%3Ccircle cx="250" cy="260" r="120" fill="%2382a56b"/%3E%3Ccircle cx="540" cy="350" r="160" fill="%23d3a44b"/%3E%3C/svg%3E',
  },
];

export function ReportWorkbench() {
  const [date, setDate] = React.useState('2026-11-16');
  const [time, setTime] = React.useState('09:00');
  const [range, setRange] = React.useState<DateRangeValue>({ start: '2026-11-01', end: '2026-11-16' });
  const [filterError, setFilterError] = React.useState<string | undefined>();
  const [status, setStatus] = React.useState('已载入 4 份区域报表');
  const [region, setRegion] = React.useState('east');
  const [expandedRegions, setExpandedRegions] = React.useState(['china']);
  const [view, setView] = React.useState('table');
  const [pinned, setPinned] = React.useState(false);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [selectedMedia, setSelectedMedia] = React.useState('chart');
  const [removedMedia, setRemovedMedia] = React.useState<string[]>([]);
  const [snapPoint, setSnapPoint] = React.useState<number | string | null>(0.45);
  const [split, setSplit] = React.useState(28);
  const [scrollRoot, setScrollRoot] = React.useState<HTMLDivElement | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = React.useState('snapshot-1');
  const [overflowExpanded, setOverflowExpanded] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const mediaReturnFocus = React.useRef<HTMLElement | null>(null);
  const reversedRange = Boolean(range.start && range.end && range.start > range.end);
  const activeRegion = regions.find(item => item.id === region) ?? regions[0];
  const visibleMedia = media.filter(item => !removedMedia.includes(item.id));

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reversedRange) {
      setFilterError('结束日期应晚于或等于开始日期');
      setStatus('请修正日期范围后再运行报表');
      return;
    }
    setFilterError(undefined);
    setStatus(`筛选已应用：${activeRegion.label}，${range.start ?? '未设开始日期'} 至 ${range.end ?? '未设结束日期'}，更新于 ${date} ${time}`);
    setRunning(true);
  }

  function openMedia(id: string,trigger:HTMLElement) {
    mediaReturnFocus.current = trigger;
    setSelectedMedia(id);
    setLightboxOpen(true);
  }

  function rememberMediaTrigger(event:React.MouseEvent<HTMLButtonElement>) {
    mediaReturnFocus.current = event.currentTarget;
  }

  return <CompletionPresentation><Container><Stack paddingInline="section" paddingBlock="section" gap="section">
    <PageHeader title="经营报表工作台" description="样例经营数据工作区：筛选区域经营数据，查看资料并记录审阅进度。" />
    <TopNav label="报表导航" sections={[
      { id: 'reports', label: '工作台', columns: [
        { label: '常用视图', links: [
          { id: 'overview-link', label: '执行摘要', href: '#overview' },
          { id: 'performance-link', label: '区域表现', href: '#performance' },
          { id: 'evidence-link', label: '审阅资料', href: '#evidence' },
        ] },
        { label: '管理', links: [
          { id: 'filters-link', label: '查询条件', href: '#filters' },
          { id: 'activity-link', label: '更新记录', href: '#activity' },
        ] },
      ] },
    ]} />
    <Toolbar aria-label="工作台快捷操作">
      <ButtonGroup.Root aria-label="报表呈现方式" orientation="horizontal">
        <ButtonGroup.Button aria-pressed={view === 'table'} onClick={() => setView('table')}>表格</ButtonGroup.Button>
        <ButtonGroup.Button aria-pressed={view === 'trend'} onClick={() => setView('trend')}>趋势</ButtonGroup.Button>
        <ButtonGroup.Button aria-pressed={view === 'notes'} onClick={() => setView('notes')}>审阅笔记</ButtonGroup.Button>
      </ButtonGroup.Root>
      <BottomSheet.Root snapPoints={[0.45, 0.9]} snapPoint={snapPoint} defaultSnapPoint={0.45} onSnapPointChange={setSnapPoint}>
        <BottomSheet.Trigger render={<Button variant="outline" />}>打开筛选说明</BottomSheet.Trigger>
        <BottomSheet.Content aria-label="筛选说明" handleLabel="调整说明面板高度">
          <Stack gap="content">
            <BottomSheet.Title>筛选说明</BottomSheet.Title>
            <BottomSheet.Description>查看日期范围、报表时刻与区域口径。</BottomSheet.Description>
            <p>调整面板顶部把手可以查看更长的说明，内部内容可独立滚动。</p>
            <List.Root aria-label="筛选说明条目">
              <List.Item>开始日期与结束日期共同限定统计区间。</List.Item>
              <List.Item>区域口径按资料所属团队统计；未选择区域时汇总全部已授权区域。</List.Item>
              <List.Item>如遇跨日数据，报表日期表示业务日期，更新时间按页面时区展示。</List.Item>
              <List.Item>同比口径使用上一个相同自然日范围。</List.Item>
              <List.Item>目标值来自本月已确认的经营计划快照。</List.Item>
              <List.Item>回款状态以最近一次到账核对结果为准。</List.Item>
              <List.Item>附件中的金额按报表币种展示。</List.Item>
              <List.Item>历史快照保留生成时的筛选参数。</List.Item>
              <List.Item>待复核记录不会计入已确认回款。</List.Item>
              <List.Item>时间输入按页面当前业务时区解释。</List.Item>
              <List.Item>导出内容与当前已应用的筛选条件一致。</List.Item>
              <List.Item>权限范围只影响当前用户可见的区域和资料。</List.Item>
            </List.Root>
            <BottomSheet.Close render={<Button variant="outline" />}>关闭说明</BottomSheet.Close>
          </Stack>
        </BottomSheet.Content>
      </BottomSheet.Root>
    </Toolbar>

    <Section aria-label="报表卡片集合" title="最近使用">
      <Grid minItemWidth="var(--layout-field-min)">
        <ClickableCard title="营收简报" onAction={() => setStatus('已打开营收简报')}>
          <p>本周实收较上周增长 8.4%，逾期项已单独标出。</p>
          <Button variant="text" aria-label="固定营收简报" onClick={() => { setPinned(value => !value); setStatus(pinned ? '已取消固定营收简报' : '已固定营收简报'); }}>
            {pinned ? '取消固定' : '固定到工作区'}
          </Button>
        </ClickableCard>
        <ClickableCard title="区域回款核对" href="#performance">
          <p>查看各区域本月到账与目标差额。</p>
        </ClickableCard>
      </Grid>
    </Section>

    <Resizable label="调整报表目录与内容宽度" value={split} onValueChange={setSplit} min={20} max={42}
      first={<Stack gap="content"><Typography.Heading level={2}>报告目录</Typography.Heading>
        <Outline label="报告目录" items={reportSections} scrollRoot={scrollRoot}/>
        <Typography.Text tone="muted">用分隔条方向键调整宽度。</Typography.Text>
      </Stack>}
      second={<div ref={setScrollRoot} style={{ maxBlockSize: 'min(100dvh,var(--layout-dialog-max-width))', overflow: 'auto', minInlineSize: 0 }}>
        <Stack gap="section">
          <section id="overview" aria-labelledby="overview-heading">
            <Typography.Heading id="overview-heading" level={2}>执行摘要</Typography.Heading>
            <Typography.Text tone="muted">以下指标、记录和附件均为演示样例。</Typography.Text>
            <Grid minItemWidth="var(--layout-field-min)">
              <article><Typography.Text tone="muted">本周实收</Typography.Text><Typography.Heading level={3}>¥ 2,481,600</Typography.Heading></article>
              <article><Typography.Text tone="muted">目标完成</Typography.Text><Typography.Heading level={3}>86.2%</Typography.Heading></article>
              <article><Typography.Text tone="muted">待复核事项</Typography.Text><Typography.Heading level={3}>4 项</Typography.Heading></article>
            </Grid>
            <Blockquote attribution="经营分析组周报">
              回款节奏总体稳定。华东区新增合同带来增长，华南区有两笔款项需要确认到账日期。<Citation href="#snapshot-2">查看核对记录</Citation>
            </Blockquote>
          </section>

          <section id="filters" aria-labelledby="filters-heading">
            <Typography.Heading id="filters-heading" level={2}>查询条件</Typography.Heading>
            <form aria-label="报表筛选" noValidate onSubmit={applyFilters}>
              <Stack gap="content">
                <ComplexSelector label="统计区域" displayValue={activeRegion.label} value={region} name="region" required
                  onValueChange={setRegion}>
                  {({ value, select, close }) => <Stack gap="text">
                    <TreeList label="选择统计区域" items={regionTree} selectedId={value}
                      expandedIds={expandedRegions} onExpandedChange={setExpandedRegions}
                      onSelect={id => { if (regions.some(item => item.id === id)) select(id); }}/>
                    <Button variant="text" onClick={close}>取消</Button>
                  </Stack>}
                </ComplexSelector>
                <DateRangeInput label="统计日期范围" startName="start-date" endName="end-date" value={range}
                  onValueChange={next => { setRange(next); if (next.start && next.end && next.start <= next.end) setFilterError(undefined); }}
                  startLabel="开始日期" endLabel="结束日期" calendarLabel="选择统计日期" required error={filterError}/>
                <Grid minItemWidth="var(--layout-field-min)">
                  <DateInput label="报表业务日期" name="report-date" value={date} required onChange={event => setDate(event.target.value)} />
                  <TimeInput label="统计截止时间" name="report-time" value={time} required onChange={event => setTime(event.target.value)} />
                </Grid>
                <Toolbar>
                  <Button type="submit">运行报表</Button>
                  <span role="status" aria-live="polite">{status}</span>
                </Toolbar>
              </Stack>
            </form>
          </section>

          <section id="performance" aria-labelledby="performance-heading">
            <Stack gap="content">
              <Typography.Heading id="performance-heading" level={2}>区域表现</Typography.Heading>
              <Stack direction="horizontal" align="center" gap="text" wrap>
                <Typography.Text>数据更新时间：<Timestamp value={Date.UTC(2026, 10, 16, 1, 15)} locale="zh-CN" timeZone="UTC" /></Typography.Text>
                <Typography.Text>本轮计算用时：<Timer start={Date.UTC(2026, 10, 16, 1, 14, 10)} end={Date.UTC(2026, 10, 16, 1, 15, 2)} /></Typography.Text>
                <HoverCard.Root>
                  <HoverCard.Trigger render={<Button variant="text" />}>偏差率口径</HoverCard.Trigger>
                  <HoverCard.Content aria-label="偏差率说明">偏差率按实际回款与目标回款的差额除以目标回款计算。</HoverCard.Content>
                </HoverCard.Root>
                <InfoTip label="统计周期说明">统计周期使用所选业务日期范围，跨日到账按到账记录所属日期归集。</InfoTip>
              </Stack>
              {view === 'table' && <MetadataList>
                <MetadataList.Entry label="华东区">实收 ¥ 1,204,000，目标完成 91.4%</MetadataList.Entry>
                <MetadataList.Entry label="华北区">实收 ¥ 802,600，目标完成 84.8%</MetadataList.Entry>
                <MetadataList.Entry label="华南区">实收 ¥ 475,000，目标完成 76.3%</MetadataList.Entry>
              </MetadataList>}
              {view === 'trend' && <AspectRatio ratio={16 / 9} role="img" aria-label="区域回款趋势预览">
                <img src={media[0].src} alt="华东区营收趋势" />
                <Overlay placement="top">已复核 · {activeRegion.label}</Overlay>
              </AspectRatio>}
              {view === 'notes' && <Blockquote attribution="本次筛选">
                {activeRegion.label}的报告范围为 {range.start} 至 {range.end}，截止时刻 {time}。<Citation href="#activity">查看更新记录</Citation>
              </Blockquote>}
              <Typography.Text><Indicator kind="checkbox" checked={running}/> 已运行当前筛选条件</Typography.Text>
              <Typography.Text><Indicator kind="check" checked={pinned}/> 已固定重点报告</Typography.Text>
            </Stack>
          </section>

          <section id="evidence" aria-labelledby="evidence-heading">
            <Stack gap="content">
              <Typography.Heading id="evidence-heading" level={2}>审阅资料</Typography.Heading>
              <Toolbar>
                <Lightbox.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
                  <Lightbox.Trigger render={<Button variant="outline" onClick={rememberMediaTrigger} />}>打开媒体查看器</Lightbox.Trigger>
                  <Lightbox.Content title="报表附件" items={visibleMedia} value={selectedMedia} onValueChange={setSelectedMedia}
                    previousLabel="上一份资料" nextLabel="下一份资料" closeLabel="关闭媒体查看器"
                    finalFocus={() => mediaReturnFocus.current} />
                </Lightbox.Root>
                <InfoTip label="附件说明">附件使用缩略图预览。删除仅会从当前工作区清单移除。</InfoTip>
              </Toolbar>
              <Grid minItemWidth="var(--layout-field-min)">
                {visibleMedia.map(item => <Thumbnail key={item.id} src={item.src} alt={item.alt}
                  openLabel={`预览${item.alt}`} removeLabel={`移除${item.alt}`}
                  onOpen={event => openMedia(item.id,event.currentTarget)}
                  onRemove={() => setRemovedMedia(values => [...values, item.id])}/>) }
              </Grid>
              <OverflowList label="关联快照" items={snapshots} itemKey={item => item.id}
                renderItem={item => <Button variant="outline" size="sm" onClick={() => setSelectedSnapshot(item.id)} aria-pressed={selectedSnapshot === item.id}>{item.label}</Button>}
                renderOverflow={hidden => <div>
                  <Button variant="outline" size="sm" aria-expanded={overflowExpanded} aria-controls={overflowExpanded ? 'hidden-snapshots' : undefined}
                    onClick={() => setOverflowExpanded(value => !value)}>另有 {hidden.length} 份快照</Button>
                  {overflowExpanded && <div id="hidden-snapshots" role="group" aria-label="折叠的报表快照">
                    {hidden.map(item => <Button key={item.id} variant="text" aria-pressed={selectedSnapshot === item.id}
                      onClick={() => { setSelectedSnapshot(item.id); setOverflowExpanded(false); }}>{item.label}</Button>)}
                  </div>}
                </div>} />
              <Typography.Text role="status">当前快照：{snapshots.find(item => item.id === selectedSnapshot)?.label}</Typography.Text>
              <List.Root aria-label="关联报表记录">
                <List.Item><List.Link href="#snapshot-1" id="snapshot-1">周度经营快照</List.Link> · 已核对</List.Item>
                <List.Item><List.Link href="#snapshot-2" id="snapshot-2">区域回款核对</List.Link> · 待补充到账凭证</List.Item>
                <List.Item><List.Link href="#snapshot-3" id="snapshot-3">新品转化观察</List.Link> · 供参考</List.Item>
              </List.Root>
            </Stack>
          </section>

          <section id="activity" aria-labelledby="activity-heading">
            <Typography.Heading id="activity-heading" level={2}>更新记录</Typography.Heading>
            <List.Root aria-label="工作台更新记录">
              <List.Item>林杉在 <Timestamp value={Date.UTC(2026, 10, 16, 1, 5)} /> 添加了回款备注。</List.Item>
              <List.Item>孙晴在 <Timestamp value={Date.UTC(2026, 10, 16, 0, 42)} /> 更新了华北区目标。</List.Item>
              <List.Item>贾宁在 <Timestamp value={Date.UTC(2026, 10, 15, 23, 18)} /> 复核了历史快照。</List.Item>
            </List.Root>
          </section>
        </Stack>
      </div>}
    />
  </Stack></Container></CompletionPresentation>;
}
