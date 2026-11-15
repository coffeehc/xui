import * as React from 'react';
import { AvatarGroup } from '@coffeehc/xui-react/avatar';
import { Button } from '@coffeehc/xui-react/button';
import { Kbd, MetadataList, Typography, VisuallyHidden } from '@coffeehc/xui-react/display';
import { StatusDot } from '@coffeehc/xui-react/feedback';
import { Container, Grid, PageHeader, Stack } from '@coffeehc/xui-react/layout';
import { TreeList, type TreeListNode } from '@coffeehc/xui-react/tree-list';

const owners = [
  {id:'lin', name:'林杉'}, {id:'sun', name:'孙晴'}, {id:'jia', name:'贾宁'}, {id:'wu', name:'吴枫'},
];
const resources = [
  {id:'apps', label:'应用服务', children:[
    {id:'gateway', label:'API 网关'}, {id:'queue', label:'消息队列'},
  ]},
  {id:'docs', label:'团队文档', children:[{id:'guide',label:'值班手册'}]},
] satisfies TreeListNode[];
const records = new Map(resources.flatMap(parent => [parent, ...parent.children]).map(item => [item.id, item]));

export function ResourceDirectory() {
  const [selected, select] = React.useState('gateway');
  const [expanded, expand] = React.useState<string[]>(['apps']);
  const item = records.get(selected)!;
  const paused = selected === 'queue';
  return <Container><Stack paddingInline="section" paddingBlock="section">
    <PageHeader title="资源目录"/>
    <Grid minItemWidth="var(--layout-field-min)">
      <Stack>
        <Button variant="outline" disabled={!expanded.length} onClick={() => expand([])}>收起全部</Button>
        <TreeList label="资源" items={resources} selectedId={selected} onSelect={select}
          expandedIds={expanded} onExpandedChange={expand} aria-describedby="directory-keys"/>
        <Typography.Text id="directory-keys" tone="muted">用方向键浏览，按 <Kbd keys={['Enter']}/> 查看详情。</Typography.Text>
      </Stack>
      <section aria-label="资源详情"><Stack>
        <Typography.Heading level={2}>{item.label}</Typography.Heading>
        <MetadataList>
          <MetadataList.Entry label="状态"><Stack direction="horizontal" align="center" gap="text">
            <StatusDot tone={paused ? 'warning' : 'success'}/>{paused ? '维护中' : '可用'}
          </Stack></MetadataList.Entry>
          <MetadataList.Entry label="负责人"><AvatarGroup label="负责人" members={paused ? owners.slice(1) : owners}
            maxVisible={2} overflowLabel={count => '查看另外 ' + count + ' 位负责人'}/></MetadataList.Entry>
        </MetadataList>
      </Stack></section>
    </Grid>
    <VisuallyHidden role="status">当前资源：{item.label}</VisuallyHidden>
  </Stack></Container>;
}
