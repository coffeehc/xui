import {CompletionPresentation} from './completion-presentation';
import * as React from 'react';
import {Button} from '@coffeehc/xui-react/button';
import {TagInput, DurationInput, TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
import {Masonry, SortableList, Tour} from '@coffeehc/xui-react/arrange';
import {AudioPlayer, ImageCompare, ImageCropper, SignaturePad, VideoPlayer} from '@coffeehc/xui-react/creative-media';
import type {CropRect, SignatureStroke} from '@coffeehc/xui-react/creative-media';
import {Countdown} from '@coffeehc/xui-react/time-display';
import {Card, Typography} from '@coffeehc/xui-react/display';
import {Container, Grid, PageHeader, Section, Stack, Toolbar} from '@coffeehc/xui-react/layout';
import {Badge} from '@coffeehc/xui-react/feedback';
import {Result} from '@coffeehc/xui-react/content-display';

type ReleaseCheck = {id:string;label:string;owner:string};

const artwork = (background:string, accent:string, title:string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 480"><rect width="720" height="480" fill="${background}"/><circle cx="560" cy="140" r="94" fill="${accent}"/><path d="M0 385 175 220l132 112 120-142 293 222v68H0Z" fill="${accent}" opacity=".82"/><rect x="42" y="42" width="348" height="116" rx="20" fill="#ffffff" fill-opacity=".88"/><text x="68" y="112" font-family="sans-serif" font-size="34" font-weight="700" fill="#191424">${title}</text></svg>`)}`;

const beforeArtwork = artwork('#e9e1d5','#b77955','春日上新');
const afterArtwork = artwork('#d4e4d8','#43866b','春日甄选');
const placementOptions = [
  {id:'campaign',label:'春季上新',children:[
    {id:'feed',label:'信息流',children:[{id:'feed-square',label:'方图'},{id:'feed-portrait',label:'竖版短片'}]},
    {id:'store',label:'店铺页面',children:[{id:'store-banner',label:'横幅'}]},
    {id:'archived',label:'已归档渠道',disabled:true,children:[{id:'legacy',label:'旧版入口'}]},
  ]},
  {id:'crm',label:'会员触达',children:[{id:'push',label:'站内通知'}]},
];

const releaseChecks:ReleaseCheck[] = [
  {id:'copy',label:'校对标题与落地页',owner:'林杉'},
  {id:'rights',label:'确认图片与音乐授权',owner:'许安'},
  {id:'crop',label:'复核各渠道封面裁切',owner:'周桐'},
  {id:'schedule',label:'核对发布时间与时长',owner:'陈禾'},
];

const placements = [
  {title:'信息流方图',description:'建议文案与价格信息清楚可读。',badge:'1:1'},
  {title:'竖版短片',description:'字幕避开底部按钮和头像区域。',badge:'9:16'},
  {title:'店铺横幅',description:'确认主标题在窄屏仍保持完整。',badge:'宽屏'},
  {title:'会员通知',description:'标题与推送摘要使用同一活动名称。',badge:'站内'},
];

function createPreviewWav() {
  const sampleRate = 8000;
  const sampleCount = 1200;
  const buffer = new ArrayBuffer(44 + sampleCount * 2);
  const view = new DataView(buffer);
  const write = (offset:number,text:string) => Array.from(text).forEach((character,index) => view.setUint8(offset + index,character.charCodeAt(0)));
  write(0,'RIFF'); view.setUint32(4,36 + sampleCount * 2,true); write(8,'WAVE'); write(12,'fmt ');
  view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true); view.setUint32(28,sampleRate * 2,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true); write(36,'data'); view.setUint32(40,sampleCount * 2,true);
  for (let index = 0; index < sampleCount; index++) {
    const envelope = Math.min(1,index / 100,(sampleCount - index) / 100);
    view.setInt16(44 + index * 2,Math.round(Math.sin(index / sampleRate * Math.PI * 2 * 440) * 7000 * envelope),true);
  }
  return URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
}

export function AssetWorkbench() {
  const [tags,setTags] = React.useState(['春季上新','会员专享']);
  const [duration,setDuration] = React.useState<number|null>(95);
  const [placementsSelected,setPlacementsSelected] = React.useState<string[]>(['feed-square','store-banner']);
  const [checks,setChecks] = React.useState(releaseChecks);
  const [compare,setCompare] = React.useState(48);
  const [crop,setCrop] = React.useState<CropRect>({x:0.08,y:0.1,width:0.78,height:0.72});
  const [signature,setSignature] = React.useState<readonly SignatureStroke[]>([]);
  const [exportedPreview,setExportedPreview] = React.useState<{url:string;size:number}|null>(null);
  const [audioSrc,setAudioSrc] = React.useState('');
  const [audioMetadata,setAudioMetadata] = React.useState<{duration:number}|null>(null);
  const [videoRevision,setVideoRevision] = React.useState(0);
  const [releaseDue,setReleaseDue] = React.useState(() => Date.now() + 5 * 60_000);
  const [countdownComplete,setCountdownComplete] = React.useState(false);
  const [tourOpen,setTourOpen] = React.useState(false);
  const [tourIndex,setTourIndex] = React.useState(0);
  const [tourNotice,setTourNotice] = React.useState('尚未开始巡检');
  const tourTrigger = React.useRef<HTMLButtonElement>(null);
  const placementsRef = React.useRef<HTMLDivElement>(null);
  const compareRef = React.useRef<HTMLDivElement>(null);
  const signatureRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const url = createPreviewWav();
    setAudioSrc(url);
    return () => URL.revokeObjectURL(url);
  },[]);
  React.useEffect(() => () => {
    if (exportedPreview) URL.revokeObjectURL(exportedPreview.url);
  },[exportedPreview]);

  const tourSteps = [
    {id:'placement',title:'核对发布渠道',description:'确认本次活动使用的渠道和封面比例。',target:() => placementsRef.current},
    {id:'compare',title:'复核封面版本',description:'对照修订前后画面，再检查裁切范围。',target:() => compareRef.current},
    {id:'signature',title:'完成授权确认',description:'确认授权材料已留档，再签署发布确认。',target:() => signatureRef.current},
  ];

  const videoSources = ['data:video/mp4;base64,AAAA','data:video/mp4;base64,AQIDBA=='];

  return <CompletionPresentation><Container><Stack paddingInline="section" paddingBlock="section" gap="section">
    <PageHeader title="素材发布工作台" description="整理发布信息、复核创意素材并确认上线前检查项。" />
    <Toolbar aria-label="发布操作">
      <Button ref={tourTrigger} onClick={() => {setTourIndex(0);setTourOpen(true);setTourNotice('正在检查发布资料');}}>开始发布巡检</Button>
      <Countdown aria-label="上线倒计时" until={releaseDue} onComplete={() => setCountdownComplete(true)} />
      <Button variant="secondary" onClick={() => {setCountdownComplete(false);setReleaseDue(Date.now() + 1500);}}>缩短演示时限</Button>
      <Typography.Text role="status">{countdownComplete ? '发布窗口已到' : tourNotice}</Typography.Text>
    </Toolbar>

    <Section title="发布资料" id="asset-brief">
      <Grid minItemWidth="var(--layout-field-min)" gap="content">
        <Stack gap="content">
          <TagInput label="活动标签" value={tags} onValueChange={setTags} name="campaign-tags" placeholder="输入标签后按 Enter" />
          <DurationInput label="短片时长" value={duration} onValueChange={setDuration} name="clip-duration" required />
          <Typography.Text role="status">当前时长：{duration === null ? '未填写' : `${Math.floor(duration / 60)} 分 ${duration % 60} 秒`}</Typography.Text>
        </Stack>
        <Stack gap="content">
          <TreeMultiSelect label="投放渠道" options={placementOptions} value={placementsSelected} onValueChange={setPlacementsSelected} name="placements" />
          <Typography.Text role="status">已选发布位置：{placementsSelected.length}</Typography.Text>
          <Button variant="secondary" onClick={() => setTourNotice('发布资料已保存到本地草稿')}>保存本地草稿</Button>
        </Stack>
      </Grid>
    </Section>

    <Section title="渠道素材" id="placements" ref={placementsRef}>
      <Masonry aria-label="渠道素材要求" minItemWidth="var(--layout-field-min)">
        {placements.map(item => <Card key={item.title} title={item.title} description={item.description} badge={{label:item.badge,tone:'info'}} />)}
      </Masonry>
      <Stack gap="content">
        <Typography.Heading level={3}>上线前检查</Typography.Heading>
        <SortableList label="发布确认步骤" items={checks} itemKey={item => item.id} onValueChange={setChecks}
          renderItem={item => <Stack direction="horizontal" align="center" justify="space-between" wrap>
            <Typography.Text>{item.label}</Typography.Text><Badge tone="neutral">负责人：{item.owner}</Badge>
          </Stack>} />
        <Typography.Text role="status">当前顺序：{checks.map(item => item.label).join(' → ')}</Typography.Text>
      </Stack>
    </Section>

    <Section title="封面与裁切" id="creative-assets" ref={compareRef}>
      <Grid minItemWidth="var(--layout-field-min)" gap="content">
        <Stack gap="content">
          <ImageCompare label="修订前后封面" before={{src:beforeArtwork,alt:'修订前的春日上新封面'}} after={{src:afterArtwork,alt:'修订后的春日甄选封面'}} value={compare} onValueChange={setCompare} />
          <Typography.Text role="status">对照位置：{compare}%</Typography.Text>
        </Stack>
        <Stack gap="content">
          <ImageCropper label="封面裁切范围" src={afterArtwork} alt="春日甄选封面裁切预览" value={crop} onValueChange={setCrop}
            onExport={blob => setExportedPreview({url:URL.createObjectURL(blob),size:blob.size})} />
          <Typography.Text role="status">裁切区域：{Math.round(crop.width * 100)}% × {Math.round(crop.height * 100)}%</Typography.Text>
          {exportedPreview && <Stack gap="text">
            <Typography.Text role="status">封面预览已导出为 PNG（{exportedPreview.size} 字节）。</Typography.Text>
            <Toolbar>
              <Typography.Link href={exportedPreview.url} download="春日甄选封面.png">下载导出的封面 PNG</Typography.Link>
              <Button variant="secondary" onClick={() => setExportedPreview(null)}>清除导出预览</Button>
            </Toolbar>
          </Stack>}
        </Stack>
      </Grid>
    </Section>

    <Section title="授权签署与媒体预览" id="approval" ref={signatureRef}>
      <Grid minItemWidth="var(--layout-field-min)" gap="content">
        <Stack gap="content">
          <Typography.Heading level={3}>授权确认</Typography.Heading>
          <SignaturePad label="发布授权签名" value={signature} onValueChange={setSignature} name="release-signature" />
          <Typography.Text role="status">已记录签名笔画：{signature.length}</Typography.Text>
          <Button onClick={() => setTourNotice(signature.length ? '授权签名已加入发布记录' : '请先完成授权签名')}>确认授权记录</Button>
        </Stack>
        <Stack gap="content">
          <Typography.Heading level={3}>片头与配乐</Typography.Heading>
          {audioSrc && <AudioPlayer label="活动提示音预览" src={audioSrc} transcript={<p>提示音：春季活动开始。</p>}
            onLoadStart={() => setAudioMetadata(null)} onError={() => setAudioMetadata(null)}
            onLoadedData={event => {
              const audio = event.currentTarget;
              if (audio.readyState >= 2 && Number.isFinite(audio.duration) && audio.duration > 0) {
                setAudioMetadata({duration:audio.duration});
              }
            }} />}
          {audioMetadata && <Typography.Text role="status">音频预览已就绪，时长 {audioMetadata.duration.toFixed(2)} 秒。</Typography.Text>}
          <VideoPlayer label="片头视频预览" src={videoSources[videoRevision]} poster={afterArtwork}
            transcript={<p>片头旁白：春日甄选，即将开始。</p>}>
            <track kind="captions" srcLang="zh" label="中文字幕" default src="data:text/vtt,WEBVTT%0A%0A00:00:00.000%20--%3E%2000:00:01.000%0A春日甄选" />
          </VideoPlayer>
          <Button variant="secondary" onClick={() => setVideoRevision(value => (value + 1) % videoSources.length)}>更换待核片头来源</Button>
          <Typography.Text role="status">当前片头来源版本：{videoRevision + 1}</Typography.Text>
        </Stack>
      </Grid>
    </Section>

    <Result title="发布准备状态" description="所有改动均保存在当前页面的示例状态中。" tone={countdownComplete ? 'warning' : 'neutral'} />
    <Tour open={tourOpen} onOpenChange={open => {setTourOpen(open);if(!open)setTourNotice('巡检已结束');}}
      index={tourIndex} onIndexChange={setTourIndex} finalFocus={tourTrigger} steps={tourSteps} />
  </Stack></Container></CompletionPresentation>;
}
