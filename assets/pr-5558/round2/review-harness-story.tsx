// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {Meta, StoryObj} from '@storybook/react';
import {Badge} from '@astryxdesign/core/Badge';

const meta: Meta = {
  title: 'Core/Badge Review 5558',
  parameters: {layout: 'centered'},
};

export default meta;
type Story = StoryObj;

export const RecoveryMatrix: Story = {
  render: () => (
    <div
      data-review5558-root="recovery-matrix"
      style={{display: 'grid', gap: 20, width: 260}}
    >
      <div>
        <div>string clipped</div>
        <div style={{width: 100, outline: '1px dashed var(--color-border)', padding: 4}}>
          <Badge variant="pink" label="Awaiting security review" />
        </div>
      </div>
      <div>
        <div>number clipped</div>
        <div style={{width: 86, outline: '1px dashed var(--color-border)', padding: 4}}>
          <Badge variant="info" label={1234567890123456} />
        </div>
      </div>
      <div>
        <div>rich clipped</div>
        <div style={{width: 100, outline: '1px dashed var(--color-border)', padding: 4}}>
          <Badge variant="warning" label={<><strong>Awaiting</strong> security review</>} />
        </div>
      </div>
      <div>
        <div>short control</div>
        <div style={{width: 220, outline: '1px dashed var(--color-border)', padding: 4}}>
          <Badge variant="success" label="Active" />
        </div>
      </div>
    </div>
  ),
};
