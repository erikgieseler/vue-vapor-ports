<template>
  <div>
    <div id="icon-wrap">
      <Icon
        id="parent-id"
        class="parent-class"
        style="color: rgb(1, 2, 3); outline: 1px solid rgb(255, 0, 0);"
        data-animal="bird"
        aria-hidden="true"
        width="50"
        height="40"
        @click="interaction.clicks++"
      />
    </div>
    <div id="component-wrap">
      <ComponentIcon class="component-class" data-kind="component" />
    </div>
    <div id="skip-wrap">
      <SkipIcon class="skip-parent" />
    </div>
    <div id="style-wrap">
      <StyleIcon class="style-parent" style="color: rgb(9, 8, 7);" />
    </div>
    <div id="ns-wrap">
      <NamespacedIcon />
    </div>
    <div id="style-skip-wrap">
      <StyleSkipIcon id="style-skip-icon" />
    </div>
    <div id="multi-style-wrap">
      <MultiStyleIcon />
    </div>
    <pre id="raw">{{ raw }}</pre>
    <div id="url">{{ url }}</div>
  </div>
</template>

<script setup vapor>
import Icon from './assets/simple.svg'
import ComponentIcon from './assets/simple.svg?component'
import SkipIcon from './assets/skip.svg?skipsvgo'
import StyleIcon from './assets/style.svg'
import StyleSkipIcon from './assets/style.svg?skipsvgo'
import MultiStyleIcon from './assets/style-multi.svg?skipsvgo'
import NamespacedIcon from './assets/namespaced.svg'
import raw from './assets/simple.svg?raw'
import url from './assets/simple.svg?url'
import { interaction } from './state'
</script>
