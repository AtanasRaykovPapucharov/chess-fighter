<template>
  <q-layout view="hHh lpR fFf">
    <!-- обратно към Game Book Hub – горе вдясно (вляво е логото на играта) -->
    <gbh-hub-link floating corner="tr" to="games"></gbh-hub-link>
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>
