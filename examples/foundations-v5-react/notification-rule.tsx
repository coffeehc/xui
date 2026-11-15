import * as React from 'react';
import { Button } from '@coffeehc/xui-react/button';
import { MetadataList, Typography } from '@coffeehc/xui-react/display';
import { Fieldset, SelectableCard } from '@coffeehc/xui-react/forms';
import { Container, Grid, PageHeader, Stack, Toolbar } from '@coffeehc/xui-react/layout';
import { Stepper } from '@coffeehc/xui-react/navigation';
import { Slider } from '@coffeehc/xui-react/slider';

const steps = [
  { id: 'channel', label: '送达渠道' },
  { id: 'hours', label: '接收时段' },
  { id: 'review', label: '核对规则' },
];
const hourLabel = (hour: number) => String(hour).padStart(2, '0') + ':00';

export function NotificationRule() {
  const [page, setPage] = React.useState(0);
  const [channel, setChannel] = React.useState('inbox');
  const [hours, setHours] = React.useState([9, 18]);
  const [weekends, setWeekends] = React.useState(false);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const lastPage = React.useRef(page);
  React.useLayoutEffect(() => {
    if (page !== lastPage.current) heading.current?.focus();
    lastPage.current = page;
  }, [page]);

  return <Container><Stack paddingInline="section" paddingBlock="section">
    <PageHeader title="通知规则"/>
    <Stepper aria-label="规则设置进度" steps={steps} current={steps[page].id}/>
    <Typography.Heading level={2} ref={heading} tabIndex={-1}>{steps[page].label}</Typography.Heading>
    <form aria-label="通知规则草稿" onSubmit={event => {event.preventDefault();if (page < steps.length - 1) setPage(page + 1);}}>
      <Stack>
        {page === 0 && <Fieldset legend="发送到">
          <Grid minItemWidth="var(--layout-field-min)">
            <SelectableCard type="radio" name="channel" value="inbox" checked={channel === 'inbox'}
              onChange={event => setChannel(event.target.value)} label="站内消息" description="在消息中心查看通知。"/>
            <SelectableCard type="radio" name="channel" value="email" checked={channel === 'email'}
              onChange={event => setChannel(event.target.value)} label="电子邮件" description="发送到已登记的邮箱。"/>
          </Grid>
        </Fieldset>}
        {page === 1 && <>
          <Slider.Root name="hour" min={0} max={23} step={1} minStepsBetweenValues={1}
            thumbCollisionBehavior="none" value={hours} onValueChange={setHours}>
            <Slider.Label>允许接收的时段</Slider.Label>
            <Slider.Value>{(_, values) => values.map(hourLabel).join(' – ')}</Slider.Value>
            <Slider.Control><Slider.Track><Slider.Indicator/></Slider.Track>
              <Slider.Thumb index={0} aria-label="最早时刻" getAriaValueText={(_, hour) => hourLabel(hour)}/>
              <Slider.Thumb index={1} aria-label="最晚时刻" getAriaValueText={(_, hour) => hourLabel(hour)}/>
            </Slider.Control>
          </Slider.Root>
          <SelectableCard type="checkbox" name="weekends" value="yes" label="包含周末" checked={weekends}
            onChange={event => setWeekends(event.target.checked)}/>
        </>}
        {page === 2 && <MetadataList>
          <MetadataList.Entry label="送达渠道">{channel === 'inbox' ? '站内消息' : '电子邮件'}</MetadataList.Entry>
          <MetadataList.Entry label="接收时段">{hours.map(hourLabel).join(' – ')}</MetadataList.Entry>
          <MetadataList.Entry label="接收日期">{weekends ? '每天' : '仅工作日'}</MetadataList.Entry>
        </MetadataList>}
        <Toolbar>
          {page > 0 && <Button variant="outline" onClick={() => setPage(page - 1)}>上一步</Button>}
          {page < steps.length - 1 && <Button type="submit">下一步</Button>}
        </Toolbar>
      </Stack>
    </form>
  </Stack></Container>;
}
