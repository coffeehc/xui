import {CompletionPresentation} from './completion-presentation';
import * as React from 'react';
import { Button } from '@coffeehc/xui-react/button';
import { Cascader, ColorPicker, EditableText, MentionsInput, OTPInput, Rating, Transfer } from '@coffeehc/xui-react/advanced-fields';
import { Affix, BackToTop, InfiniteScroll, VirtualList } from '@coffeehc/xui-react/collection-tools';
import { Comment, Divider, ExpandableText, FileCard, Highlight, Result, Timeline } from '@coffeehc/xui-react/content-display';
import { Markdown } from '@coffeehc/xui-react/markdown';
import { MobileNav, SnapPaging, SwipeActions } from '@coffeehc/xui-react/mobile-navigation';
import { Container, Grid, PageHeader, Section, Stack, Toolbar } from '@coffeehc/xui-react/layout';
import { Tag, Typography } from '@coffeehc/xui-react/display';

type ReviewItem = { id: string; title: string; excerpt: string; author: string; status: '待审' | '复核中' };
type ReviewNote = { id: string; author: string; text: string };

const categories = [
  { id: 'media', label: '媒体内容', children: [
    { id: 'short-video', label: '短视频' },
    { id: 'live', label: '直播回放' },
  ] },
  { id: 'editorial', label: '编辑稿件', children: [
    { id: 'feature', label: '专题文章' },
    { id: 'notice', label: '公告通知' },
  ] },
];

const reviewerOptions = [
  { id: 'lin', label: '林杉 · 主编' },
  { id: 'sun', label: '孙晴 · 法务' },
  { id: 'jia', label: '贾宁 · 事实核查' },
  { id: 'wu', label: '吴枫 · 品牌审核' },
  { id: 'yuan', label: '袁澄 · 频道编辑' },
  { id: 'zhou', label: '周桐 · 值班编辑' },
];

const reviewPages = [
  { id: 'sponsor', label: '赞助标注', content: <><Typography.Heading level={3}>赞助标注</Typography.Heading><p>核实赞助关系是否在正文和封面同时说明。</p></> },
  { id: 'claims', label: '事实核查', content: <><Typography.Heading level={3}>事实核查</Typography.Heading><p>逐条确认引用来源和数据日期。</p></> },
  { id: 'rights', label: '授权检查', content: <><Typography.Heading level={3}>授权检查</Typography.Heading><p>确认图片、视频片段及人物肖像授权。</p></> },
];

const initialItems: ReviewItem[] = Array.from({ length: 8 }, (_, index) => ({
  id: `review-${index + 1}`,
  title: `春季消费观察稿件 ${String(index + 1).padStart(2, '0')}`,
  excerpt: index % 2 ? '待核查数据来源与引用日期。' : '补充赞助标注并复核封面文字。',
  author: ['林杉', '孙晴', '贾宁', '吴枫'][index % 4],
  status: index === 0 ? '复核中' : '待审',
}));

const virtualNotes: ReviewNote[] = Array.from({ length: 120 }, (_, index) => ({
  id: `note-${index + 1}`,
  author: ['林杉', '孙晴', '贾宁', '吴枫'][index % 4],
  text: `审核意见 ${index + 1}：请对照来源页确认数据口径。`,
}));

const longSummary = '本稿件汇总了春季消费趋势、重点品类变化和渠道观察。正文需要说明调查口径、样本时间范围与赞助关系，并避免将相关性描述成因果结论。编辑应核对每项数字的原始来源，标注统计日期，检查图表标题与正文一致，再确认封面文案符合发布规范。';

const sourceMarkdown = `### 数据来源与计算口径

本稿件引用[原始调查报告](https://research.example.invalid/spring-report)。请核对下面的数字、时间范围和字段名称。

| 归因字段 | 本季样例值 | 上季样例值 |
| --- | ---: | ---: |
| first-touch-attribution-source-identifier | 18.2% | 15.4% |
| 确认回款客户数 | 2,416 | 2,105 |

\`\`\`ts
export const growthRate = (current - previous) / previous;
\`\`\`

本稿件结论仍需与原始样本范围和回款记录逐项核对。`;

export function ContentReview() {
  const [category, setCategory] = React.useState(['media', 'short-video']);
  const [reviewers, setReviewers] = React.useState(['lin', 'sun']);
  const [accent, setAccent] = React.useState('#2f5f9f');
  const [rating, setRating] = React.useState(3);
  const [code, setCode] = React.useState('');
  const [title, setTitle] = React.useState('春季消费观察：趋势与证据');
  const [commentDraft, setCommentDraft] = React.useState('');
  const [activePage, setActivePage] = React.useState(0);
  const [activeNav, setActiveNav] = React.useState('queue');
  const [queue, setQueue] = React.useState(initialItems);
  const [loadCount, setLoadCount] = React.useState(0);
  const [hasMore, setHasMore] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [swipeOpen, setSwipeOpen] = React.useState(false);
  const [result, setResult] = React.useState('草稿尚未提交复核');
  const [attachmentPresent, setAttachmentPresent] = React.useState(true);
  const [tags, setTags] = React.useState(['趋势观察', '待核来源', '赞助内容']);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const virtualViewportRef = React.useRef<HTMLDivElement>(null);
  const virtualRowRef = React.useRef<HTMLSpanElement>(null);
  const [virtualGeometry, setVirtualGeometry] = React.useState({ height: 0, itemHeight: 0 });
  const loadLock = React.useRef(false);
  React.useEffect(() => {
    const viewport = virtualViewportRef.current;
    const row = virtualRowRef.current;
    if (!viewport || !row) return;
    const measure = () => setVirtualGeometry({
      height: Math.floor(viewport.clientHeight),
      itemHeight: Math.floor(row.getBoundingClientRect().height),
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);
  React.useEffect(() => {
    const sync = () => setActiveNav(location.hash.slice(1) || 'queue');
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const selectedCategory = category.at(-1) ?? '';
  const categoryLabel = categories.flatMap(parent => [parent, ...(parent.children ?? [])]).find(option => option.id === selectedCategory)?.label ?? '尚未分类';

  async function loadMore() {
    if (loadLock.current || !hasMore) return;
    loadLock.current = true;
    setLoading(true);
    await new Promise(resolve => window.setTimeout(resolve, 80));
    const nextBatch = loadCount + 1;
    setQueue(current => [...current, ...Array.from({ length: 6 }, (_, index) => {
      const number = current.length + index + 1;
      return {
        id: `review-${number}`,
        title: `春季消费观察稿件 ${String(number).padStart(2, '0')}`,
        excerpt: nextBatch > 1 ? '新载入：等待值班编辑复核。' : '追加队列：补充资料后可开始审核。',
        author: ['林杉', '孙晴', '贾宁', '吴枫'][number % 4],
        status: '待审' as const,
      };
    })]);
    setLoadCount(nextBatch);
    if (nextBatch >= 2) setHasMore(false);
    setLoading(false);
    loadLock.current = false;
  }

  const swipeActions = [
    { id: 'approve', label: '通过本稿', onAction: () => setResult('已通过：春季消费观察稿件 01') },
    { id: 'return', label: '退回修改', tone: 'danger' as const, onAction: () => setResult('已退回：请补充原始数据来源') },
  ];

  return <CompletionPresentation><Container><Stack paddingInline="section" paddingBlock="section" gap="section">
    <PageHeader title="内容审核工作台" description="检查来源、授权和表述，记录复核意见并更新稿件状态。" />
    <Affix offset={0}>
      <Toolbar aria-label="审核操作">
        <Button variant="primary" onClick={() => setResult('已提交复核：春季消费观察稿件')}>提交复核</Button>
        <Button variant="outline" onClick={() => setResult('草稿已保存在本地工作区')}>保存草稿</Button>
        <span role="status" aria-live="polite">{result}</span>
      </Toolbar>
    </Affix>

    <Section title="待审核队列" id="queue">
        <Grid minItemWidth="var(--layout-field-min)">
        <SwipeActions label="春季消费观察稿件 01 操作" actions={swipeActions} onOpenChange={setSwipeOpen}>
          <article aria-label="当前待审稿件">
            <Typography.Heading level={3}>春季消费观察稿件 01</Typography.Heading>
            <p>补充赞助标注并复核封面文字。</p>
            <Typography.Text tone="muted">作者：林杉 · 当前状态：复核中</Typography.Text>
          </article>
        </SwipeActions>
        <SnapPaging label="稿件审查分页" items={reviewPages.map(item => ({ id: item.id, label: item.label, content: item.content }))}
          value={activePage} onValueChange={setActivePage} />
      </Grid>
      <Typography.Text role="status">当前检查页：{reviewPages[activePage]?.label}</Typography.Text>
      <Result title="需要补充来源说明" description="两处数据引用尚未绑定到原始资料。" tone="warning"
        actions={<Button variant="outline" onClick={() => setResult('已加入来源核对清单')}>加入核对清单</Button>} />
    </Section>

    <Section title="稿件编辑与分派" id="editor">
      <Grid minItemWidth="var(--layout-field-min)">
        <Stack gap="content">
          <Cascader label="内容分类" options={categories} value={category} onValueChange={setCategory} name="category" required />
          <Typography.Text role="status">当前分类：{categoryLabel}</Typography.Text>
          <Transfer label="协作审核人" options={reviewerOptions} value={reviewers} onValueChange={setReviewers} name="reviewers" />
          <Typography.Text role="status">已分派：{reviewerOptions.filter(option => reviewers.includes(option.id)).map(option => option.label.split(' · ')[0]).join('、') || '暂无'}</Typography.Text>
          <ColorPicker label="稿件标记色" value={accent} onValueChange={setAccent} name="accent" swatches={['#2f5f9f', '#8f3d37', '#547744', '#73528f']} />
          <Typography.Text>当前标记色：<code>{accent}</code></Typography.Text>
          <Rating label="内容完整度" value={rating} onValueChange={setRating} max={5} name="completeness" />
          <Typography.Text role="status">完整度评分：{rating} / 5</Typography.Text>
        </Stack>
        <Stack gap="content">
          <EditableText label="稿件标题" value={title} onValueChange={setTitle} />
          <OTPInput label="复核确认码" value={code} onValueChange={setCode} length={6} name="review-code"
            onComplete={() => setResult('确认码已完整输入，可以提交复核')} />
          <Typography.Text role="status">确认码位数：{code.length} / 6</Typography.Text>
          <MentionsInput label="复核意见" value={commentDraft} onValueChange={setCommentDraft} name="review-comment"
            options={[{ id: 'lin', label: '林杉' }, { id: 'sun', label: '孙晴' }, { id: 'jia', label: '贾宁' }]} />
          <Typography.Text role="status">意见草稿：{commentDraft || '输入 @ 可提及审核人'}</Typography.Text>
        </Stack>
      </Grid>
    </Section>

    <Section title="证据与历史记录" id="evidence">
      <Grid minItemWidth="var(--layout-field-min)">
        <Stack gap="content">
          <Typography.Heading level={3}>来源摘要</Typography.Heading>
          <Stack role="group" direction="horizontal" align="center" gap="text" wrap aria-label="稿件主题标签">
            <Typography.Text>主题标签：</Typography.Text>
            {tags.map(tag => <Tag key={tag} label={tag} removeLabel={`移除主题标签 ${tag}`} onRemove={() => setTags(current => current.filter(item => item !== tag))}/>)}
          </Stack>
          <Markdown value={sourceMarkdown} tableLabel="稿件来源摘要" />
          <p><Highlight text="报告称该类产品销量增长 18%，并称本季优惠保证收益高于其他渠道。" query={['18%', '保证收益']} /></p>
          <ExpandableText text={longSummary} limit={76} expandLabel="展开完整摘要" collapseLabel="收起摘要" />
          {attachmentPresent && <FileCard name="春季消费调查来源.pdf" size={1843200} status="ready"
            onRemove={() => setAttachmentPresent(false)} removeLabel="移除来源附件" />}
          <Divider label="审核过程" />
          <Timeline label="稿件审核时间线" items={[
            { id: 'received', title: '稿件已进入审核队列', time: '09:12', status: 'neutral', children: '由频道编辑提交。' },
            { id: 'source-check', title: '开始核查数据来源', time: '09:34', status: 'warning', children: '需确认增长率样本范围。' },
            { id: 'legal', title: '法务完成赞助披露检查', time: '10:05', status: 'success', children: '封面及正文均已标注。' },
          ]} />
        </Stack>
        <Stack gap="content">
          <Comment author="孙晴" time="10:05" actions={<Button variant="text" onClick={() => setResult('已回复孙晴的审核意见')}>回复</Button>}>
            请补上增长数据的原始报告链接，并标明统计区间。
          </Comment>
          <Comment author="贾宁" time="10:21">封面中“保证收益”措辞可能构成确定性承诺，请改为中性描述。</Comment>
          <Result title="来源资料待补齐" description="审核记录会保留已提交的草稿内容。" tone="neutral" />
          {swipeOpen && <Typography.Text role="status">稿件操作已展开。</Typography.Text>}
        </Stack>
      </Grid>
    </Section>

    <Section title="审核意见流" id="history">
      <Grid minItemWidth="var(--layout-field-min)">
        <Stack gap="content">
          <Typography.Heading level={3}>最近审核意见</Typography.Heading>
          <div ref={virtualViewportRef} aria-label="最近审核意见" role="region" style={{ blockSize: 'var(--layout-table-viewport-height)', position: 'relative', overflow: 'hidden' }}>
            <span ref={virtualRowRef} aria-hidden="true" style={{ blockSize: 'var(--control-height-lg)', inlineSize: 'var(--a11y-hidden-size)', position: 'absolute', visibility: 'hidden' }}/>
            {virtualGeometry.height > 0 && virtualGeometry.itemHeight > 0 && <VirtualList label="最近审核意见" items={virtualNotes}
              itemKey={item => item.id} height={virtualGeometry.height} itemHeight={virtualGeometry.itemHeight} overscan={4}
              renderItem={item => <span>{item.author}：{item.text}</span>} />}
          </div>
        </Stack>
        <Stack gap="content">
          <Typography.Heading level={3}>待审稿件</Typography.Heading>
          <Typography.Text role="status">已载入 {queue.length} 篇待审稿件{loading ? '，正在加载' : ''}</Typography.Text>
          <div ref={scrollRef} role="region" aria-label="更多待审稿件" tabIndex={0}
            style={{ blockSize: 'var(--layout-table-viewport-height)', overflow: 'auto' }}>
            <InfiniteScroll label="加载更多待审稿件" hasMore={hasMore} loadMore={loadMore} endMessage="队列已全部载入">
              <Stack gap="content">
                {queue.map(item => <article key={item.id} aria-label={item.title}>
                  <Typography.Text>{item.title}</Typography.Text>
                  <Typography.Text tone="muted">{item.excerpt} · {item.author} · {item.status}</Typography.Text>
                </article>)}
              </Stack>
            </InfiniteScroll>
          </div>
          <BackToTop label="返回待审稿件顶部" scrollRef={scrollRef} threshold={40} />
        </Stack>
      </Grid>
    </Section>

    <MobileNav label="审核工作区导航" value={activeNav} items={[
      { id: 'queue', label: '待审队列', href: '#queue' },
      { id: 'editor', label: '稿件编辑', href: '#editor' },
      { id: 'evidence', label: '核查资料', href: '#evidence' },
      { id: 'history', label: '审核记录', href: '#history' },
    ]} />
  </Stack></Container></CompletionPresentation>;
}
