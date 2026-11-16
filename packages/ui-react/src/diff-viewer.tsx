import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import * as React from 'react';
import {diffLines} from 'diff';
import {Table,TableContainer,TableHead,TableBody,TableRow,TableHeaderCell,TableCell,TableCaption} from './table.js';

/** 按原文逐行比较，保留空白差异和无末尾换行的事实，内容只作为文本渲染。 */
export interface DiffViewerProps extends ComponentPresentationProps<'div'> {label:string;before:string;after:string;beforeLabel?:string;afterLabel?:string}
export function DiffViewer({controlSize,rootProps,label,before,after,beforeLabel='原版本',afterLabel='新版本'}:DiffViewerProps) {
  const presentation=useComponentPresentation('diffViewer',controlSize);
  const rows=React.useMemo(()=>{
    let oldLine=0,newLine=0;
    return diffLines(before,after).flatMap(change=>{
      const lines=change.value.split('\n');if(lines.at(-1)==='')lines.pop();
      return lines.map((text,index)=>({
        kind:change.added?'added':change.removed?'removed':'unchanged',text,
        oldLine:change.added?null:++oldLine,newLine:change.removed?null:++newLine,
        noNewline:index===lines.length-1&&!change.value.endsWith('\n'),
      }));
    });
  },[before,after]);
  const added=rows.filter(row=>row.kind==='added').length,removed=rows.filter(row=>row.kind==='removed').length;
  return presentation.wrap(<div {...presentation.root(rootProps,"xui-diff-viewer")}><p {...presentation.part('summary')} aria-label={`${label} 变更统计`}>新增 {added} 行，删除 {removed} 行</p>
    <TableContainer {...presentation.part('table')} aria-label={label}><Table stickyHeader={false}><TableCaption>{label}</TableCaption>
      <TableHead><TableRow><TableHeaderCell>{beforeLabel}</TableHeaderCell><TableHeaderCell>{afterLabel}</TableHeaderCell><TableHeaderCell>变化</TableHeaderCell><TableHeaderCell>内容</TableHeaderCell></TableRow></TableHead>
      <TableBody>{rows.map((row,index)=><TableRow {...presentation.part('row')} key={index} data-diff-kind={row.kind}>
        <TableCell {...presentation.part('oldLine')}>{row.oldLine}</TableCell><TableCell {...presentation.part('newLine')}>{row.newLine}</TableCell><TableCell {...presentation.part('change')}><span aria-label={row.kind==='added'?'新增':row.kind==='removed'?'删除':'保留'}>{row.kind==='added'?'+':row.kind==='removed'?'−':'='}</span></TableCell>
        <TableCell><code {...presentation.part('line')} className="xui-diff-line">{row.text}</code>{row.noNewline&&<span {...presentation.part('noNewline')} className="xui-help">（末尾无换行）</span>}</TableCell>
      </TableRow>)}</TableBody></Table></TableContainer>
  </div>);
}
