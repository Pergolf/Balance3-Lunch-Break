App({
  globalData: { launchParams: '' },
  onCreate(params) {
    this.globalData.launchParams = params || ''
  }
})
