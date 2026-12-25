import type { Language, NavSection } from './types';

export interface Translations {
  appName: string;
  nav: Record<NavSection, string>;
  common: {
    search: string;
    send: string;
    copy: string;
    copied: string;
    cancel: string;
    save: string;
    delete: string;
    clearAll: string;
    refresh: string;
    connected: string;
    offline: string;
    available: string;
    paired: string;
    pair: string;
    unpair: string;
    charging: string;
    onBattery: string;
    light: string;
    dark: string;
    system: string;
    close: string;
    more: string;
    add: string;
    edit: string;
    run: string;
    dismiss: string;
    reply: string;
    download: string;
    back: string;
    enabled: string;
    disabled: string;
    noResults: string;
  };
  overview: {
    quickActions: string;
    ringPhone: string;
    ringing: string;
    stopRing: string;
    sendPing: string;
    shareFile: string;
    sendClipboard: string;
    lockDevice: string;
    unlockDevice: string;
    remoteControl: string;
    autoClipboard: string;
    autoClipboardDesc: string;
    nowPlaying: string;
    recentNotifications: string;
    recentTransfers: string;
    nearbyDevices: string;
    nearbyDevicesDesc: string;
    verificationKey: string;
    networkInfo: string;
    viewAll: string;
    pairRequestTitle: string;
    pairRequestBody: string;
    confirmPair: string;
  };
  clipboard: {
    title: string;
    subtitle: string;
    autoSync: string;
    autoSyncDesc: string;
    ignoreSensitive: string;
    ignoreSensitiveDesc: string;
    syncFromSystem: string;
    simulateIncoming: string;
    placeholder: string;
    pushToDevice: string;
    filterAll: string;
    filterText: string;
    filterLinks: string;
    filterCode: string;
    filterPinned: string;
    pin: string;
    unpin: string;
    resend: string;
    emptyTitle: string;
    emptyDesc: string;
    sensitiveMasked: string;
    showValue: string;
    hideValue: string;
  };
  share: {
    title: string;
    subtitle: string;
    dropTitle: string;
    dropSubtitle: string;
    chooseFiles: string;
    urlPlaceholder: string;
    openOnDevice: string;
    queueTitle: string;
    historyTitle: string;
    completed: string;
    transferring: string;
    cancelled: string;
    emptyHistory: string;
  };
  remote: {
    title: string;
    subtitle: string;
    tabTouchpad: string;
    tabKeyboard: string;
    tabPresenter: string;
    touchpadHint: string;
    leftClick: string;
    middleClick: string;
    rightClick: string;
    scrollStrip: string;
    sensitivity: string;
    tapToClick: string;
    keyboardPlaceholder: string;
    sendText: string;
    specialKeys: string;
    presenterSlide: string;
    prevSlide: string;
    nextSlide: string;
    startShow: string;
    blackScreen: string;
    laserPadHint: string;
  };
  media: {
    title: string;
    subtitle: string;
    players: string;
    systemAudio: string;
    defaultOutput: string;
    mute: string;
    unmute: string;
    microphone: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    replyPlaceholder: string;
    simulateNew: string;
    mutedApps: string;
    muteApp: string;
    unmuteApp: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  messages: {
    title: string;
    subtitle: string;
    newMessage: string;
    recipientPlaceholder: string;
    phonePlaceholder: string;
    messagePlaceholder: string;
    copyOtp: string;
    autoReplyNote: string;
  };
  commands: {
    title: string;
    subtitle: string;
    addCommand: string;
    editCommand: string;
    commandName: string;
    shellCommand: string;
    category: string;
    lastOutput: string;
    emptyTitle: string;
  };
  storage: {
    title: string;
    subtitle: string;
    listView: string;
    gridView: string;
    emptyFolder: string;
    mountInfo: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    themeMode: string;
    accentColor: string;
    language: string;
    deviceIdentity: string;
    deviceName: string;
    discoverable: string;
    discoverableDesc: string;
    pluginsTitle: string;
    pluginsSubtitle: string;
    syncPreferences: string;
    compactMode: string;
    compactModeDesc: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'KDE Connect',
    nav: {
      overview: 'Overview',
      clipboard: 'Clipboard',
      share: 'Share & Files',
      remote: 'Remote Input',
      media: 'Media & Audio',
      notifications: 'Notifications',
      messages: 'Messages',
      commands: 'Run Commands',
      storage: 'Browse Files',
      connect: 'Connect PC',
      settings: 'Settings',
    },
    common: {
      search: 'Search',
      send: 'Send',
      copy: 'Copy',
      copied: 'Copied',
      cancel: 'Cancel',
      save: 'Save',
      delete: 'Delete',
      clearAll: 'Clear all',
      refresh: 'Refresh',
      connected: 'Connected',
      offline: 'Offline',
      available: 'Available to pair',
      paired: 'Paired',
      pair: 'Pair',
      unpair: 'Unpair',
      charging: 'Charging',
      onBattery: 'On battery',
      light: 'Light',
      dark: 'Dark',
      system: 'System',
      close: 'Close',
      more: 'More',
      add: 'Add',
      edit: 'Edit',
      run: 'Run',
      dismiss: 'Dismiss',
      reply: 'Reply',
      download: 'Download',
      back: 'Back',
      enabled: 'Enabled',
      disabled: 'Disabled',
      noResults: 'No matching items found.',
    },
    overview: {
      quickActions: 'Quick actions',
      ringPhone: 'Find phone',
      ringing: 'Ringing',
      stopRing: 'Stop ring',
      sendPing: 'Send ping',
      shareFile: 'Share file',
      sendClipboard: 'Sync clipboard',
      lockDevice: 'Lock screen',
      unlockDevice: 'Unlock',
      remoteControl: 'Remote input',
      autoClipboard: 'Auto clipboard sync',
      autoClipboardDesc: 'Automatically mirror copied text and links between devices.',
      nowPlaying: 'Now playing',
      recentNotifications: 'Recent notifications',
      recentTransfers: 'Recent transfers',
      nearbyDevices: 'Other devices',
      nearbyDevicesDesc: 'Manage paired workstations and discover new devices on your Wi-Fi.',
      verificationKey: 'Key',
      networkInfo: 'Local Wi-Fi',
      viewAll: 'View all',
      pairRequestTitle: 'Pair with device',
      pairRequestBody: 'Verify that both devices display the same SHA-256 pairing key before accepting.',
      confirmPair: 'Confirm pairing',
    },
    clipboard: {
      title: 'Auto clipboard sync',
      subtitle: 'Seamlessly share text, links, and snippets across all paired devices.',
      autoSync: 'Automatic sync',
      autoSyncDesc: 'Watch clipboard changes and send automatically to the active device.',
      ignoreSensitive: 'Ignore passwords',
      ignoreSensitiveDesc: 'Skip clipboard items marked as sensitive or resembling secrets.',
      syncFromSystem: 'Read local clipboard',
      simulateIncoming: 'Simulate incoming',
      placeholder: 'Paste or type text, a link, or a snippet to push right now...',
      pushToDevice: 'Push to device',
      filterAll: 'All',
      filterText: 'Text',
      filterLinks: 'Links',
      filterCode: 'Code',
      filterPinned: 'Pinned',
      pin: 'Pin',
      unpin: 'Unpin',
      resend: 'Send again',
      emptyTitle: 'Clipboard history is empty',
      emptyDesc: 'Copy text on either device or paste something above to sync it instantly.',
      sensitiveMasked: 'Sensitive item masked',
      showValue: 'Reveal',
      hideValue: 'Hide',
    },
    share: {
      title: 'Share & files',
      subtitle: 'Send files, photos, or URLs directly over your encrypted local connection.',
      dropTitle: 'Drop files here to send',
      dropSubtitle: 'Transferred directly over LAN without cloud upload.',
      chooseFiles: 'Choose files',
      urlPlaceholder: 'https://example.org — open link on target device',
      openOnDevice: 'Open URL',
      queueTitle: 'Active transfers',
      historyTitle: 'Transfer history',
      completed: 'Completed',
      transferring: 'Sending',
      cancelled: 'Cancelled',
      emptyHistory: 'No file transfers yet.',
    },
    remote: {
      title: 'Remote input',
      subtitle: 'Use this window as a wireless touchpad, keyboard, or presentation clicker.',
      tabTouchpad: 'Touchpad',
      tabKeyboard: 'Keyboard',
      tabPresenter: 'Presenter',
      touchpadHint: 'Move pointer here · Click or tap to send input',
      leftClick: 'Left',
      middleClick: 'Middle',
      rightClick: 'Right',
      scrollStrip: 'Scroll',
      sensitivity: 'Pointer sensitivity',
      tapToClick: 'Tap to click',
      keyboardPlaceholder: 'Type text to send directly to the focused field on the device...',
      sendText: 'Send text',
      specialKeys: 'Special keys & shortcuts',
      presenterSlide: 'Slide control',
      prevSlide: 'Previous',
      nextSlide: 'Next',
      startShow: 'Start slideshow',
      blackScreen: 'Blank screen',
      laserPadHint: 'Hold and drag to project the virtual pointer',
    },
    media: {
      title: 'Media & audio',
      subtitle: 'Control active MPRIS players and adjust per-device audio outputs.',
      players: 'Media players',
      systemAudio: 'System volume',
      defaultOutput: 'Default',
      mute: 'Mute',
      unmute: 'Unmute',
      microphone: 'Microphone',
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'View mirrored alerts, silence noisy apps, and reply inline.',
      replyPlaceholder: 'Write a quick reply...',
      simulateNew: 'Test notification',
      mutedApps: 'Muted apps',
      muteApp: 'Mute app',
      unmuteApp: 'Unmute app',
      emptyTitle: 'All caught up',
      emptyDesc: 'Incoming notifications from your paired device will appear here.',
    },
    messages: {
      title: 'Messages',
      subtitle: 'Send and receive SMS threads synced directly from your phone.',
      newMessage: 'New message',
      recipientPlaceholder: 'Contact name',
      phonePlaceholder: '+1 555 0194',
      messagePlaceholder: 'Write a message...',
      copyOtp: 'Copy code',
      autoReplyNote: 'Synced over local encrypted channel',
    },
    commands: {
      title: 'Run commands',
      subtitle: 'Trigger saved shell commands remotely on your connected workstation.',
      addCommand: 'Add command',
      editCommand: 'Edit command',
      commandName: 'Command label',
      shellCommand: 'Shell command',
      category: 'Category',
      lastOutput: 'Last output',
      emptyTitle: 'No commands configured',
    },
    storage: {
      title: 'Browse files',
      subtitle: 'Explore shared folders on the paired device over encrypted SFTP.',
      listView: 'List',
      gridView: 'Grid',
      emptyFolder: 'This folder is empty.',
      mountInfo: 'Read & write via local SFTP',
    },
    settings: {
      title: 'Settings & plugins',
      subtitle: 'Personalize Material 3 theming, language, identity, and active plugins.',
      appearance: 'Appearance',
      themeMode: 'Theme mode',
      accentColor: 'Material 3 palette',
      language: 'Language',
      deviceIdentity: 'This device',
      deviceName: 'Display name',
      discoverable: 'Visible on local network',
      discoverableDesc: 'Allow nearby devices on the same Wi-Fi to send pairing requests.',
      pluginsTitle: 'Plugins',
      pluginsSubtitle: 'Enable or disable individual KDE Connect modules for the selected device.',
      syncPreferences: 'Interface preferences',
      compactMode: 'Compact density',
      compactModeDesc: 'Tighten padding slightly for higher information density on desktop.',
    },
  },
  bn: {
    appName: 'KDE Connect',
    nav: {
      overview: 'ওভারভিউ',
      clipboard: 'ক্লিপবোর্ড',
      share: 'শেয়ার ও ফাইল',
      remote: 'রিমোট ইনপুট',
      media: 'মিডিয়া ও অডিও',
      notifications: 'নোটিফিকেশন',
      messages: 'মেসেজ',
      commands: 'কমান্ড চালান',
      storage: 'ফাইল ব্রাউজ',
      connect: 'পিসি সংযোগ',
      settings: 'সেটিংস',
    },
    common: {
      search: 'খুঁজুন',
      send: 'পাঠান',
      copy: 'কপি',
      copied: 'কপি হয়েছে',
      cancel: 'বাতিল',
      save: 'সংরক্ষণ',
      delete: 'মুছুন',
      clearAll: 'সব মুছুন',
      refresh: 'রিফ্রেশ',
      connected: 'সংযুক্ত',
      offline: 'অফলাইন',
      available: 'পেয়ারের জন্য প্রস্তুত',
      paired: 'পেয়ার করা',
      pair: 'পেয়ার করুন',
      unpair: 'আনপেয়ার',
      charging: 'চার্জিং',
      onBattery: 'ব্যাটারিতে চলছে',
      light: 'লাইট',
      dark: 'ডার্ক',
      system: 'সিস্টেম',
      close: 'বন্ধ করুন',
      more: 'আরও',
      add: 'যোগ করুন',
      edit: 'সম্পাদনা',
      run: 'চালান',
      dismiss: 'বাদ দিন',
      reply: 'রিপ্লাই',
      download: 'ডাউনলোড',
      back: 'পিছনে',
      enabled: 'চালু',
      disabled: 'বন্ধ',
      noResults: 'কোনো ফলাফল পাওয়া যায়নি।',
    },
    overview: {
      quickActions: 'দ্রুত অ্যাকশন',
      ringPhone: 'ফোন খুঁজুন',
      ringing: 'বাজছে',
      stopRing: 'রিং বন্ধ করুন',
      sendPing: 'পিং পাঠান',
      shareFile: 'ফাইল পাঠান',
      sendClipboard: 'ক্লিপবোর্ড সিংক',
      lockDevice: 'স্ক্রিন লক',
      unlockDevice: 'আনলক',
      remoteControl: 'রিমোট ইনপুট',
      autoClipboard: 'অটো ক্লিপবোর্ড সিংক',
      autoClipboardDesc: 'কপি করা টেক্সট ও লিংক স্বয়ংক্রিয়ভাবে ডিভাইসের মধ্যে সিংক হবে।',
      nowPlaying: 'এখন চলছে',
      recentNotifications: 'সাম্প্রতিক নোটিফিকেশন',
      recentTransfers: 'সাম্প্রতিক ট্রান্সফার',
      nearbyDevices: 'অন্যান্য ডিভাইস',
      nearbyDevicesDesc: 'পেয়ার করা ডিভাইস পরিচালনা করুন এবং ওয়াই-ফাইয়ে নতুন ডিভাইস খুঁজুন।',
      verificationKey: 'কী',
      networkInfo: 'লোকাল ওয়াই-ফাই',
      viewAll: 'সব দেখুন',
      pairRequestTitle: 'ডিভাইস পেয়ার করুন',
      pairRequestBody: 'গ্রহণ করার আগে উভয় ডিভাইসে একই SHA-256 পেয়ারিং কী দেখাচ্ছে কিনা যাচাই করুন।',
      confirmPair: 'পেয়ারিং নিশ্চিত করুন',
    },
    clipboard: {
      title: 'অটো ক্লিপবোর্ড সিংক',
      subtitle: 'পেয়ার করা ডিভাইসের মধ্যে টেক্সট, লিংক ও কোড সহজেই শেয়ার করুন।',
      autoSync: 'স্বয়ংক্রিয় সিংক',
      autoSyncDesc: 'ক্লিপবোর্ডের পরিবর্তন পর্যবেক্ষণ করে সক্রিয় ডিভাইসে পাঠান।',
      ignoreSensitive: 'পাসওয়ার্ড উপেক্ষা করুন',
      ignoreSensitiveDesc: 'সংবেদনশীল বা গোপনীয় হিসেবে চিহ্নিত ক্লিপবোর্ড এড়িয়ে চলুন।',
      syncFromSystem: 'লোকাল ক্লিপবোর্ড পড়ুন',
      simulateIncoming: 'ইনকামিং টেস্ট',
      placeholder: 'এখানে টেক্সট, লিংক বা স্নিপেট লিখে সাথে সাথে পাঠান...',
      pushToDevice: 'ডিভাইসে পাঠান',
      filterAll: 'সব',
      filterText: 'টেক্সট',
      filterLinks: 'লিংক',
      filterCode: 'কোড',
      filterPinned: 'পিন করা',
      pin: 'পিন',
      unpin: 'আনপিন',
      resend: 'আবার পাঠান',
      emptyTitle: 'ক্লিপবোর্ড হিস্ট্রি খালি',
      emptyDesc: 'যেকোনো ডিভাইসে টেক্সট কপি করুন অথবা উপরে লিখে তাৎক্ষণিকভাবে সিংক করুন।',
      sensitiveMasked: 'সংবেদনশীল তথ্য লুকানো আছে',
      showValue: 'দেখুন',
      hideValue: 'লুকান',
    },
    share: {
      title: 'শেয়ার ও ফাইল',
      subtitle: 'এনক্রিপ্টেড লোকাল কানেকশনে সরাসরি ফাইল, ছবি বা লিংক পাঠান।',
      dropTitle: 'পাঠাতে এখানে ফাইল ছেড়ে দিন',
      dropSubtitle: 'ক্লাউড আপলোড ছাড়াই সরাসরি লোকাল নেটওয়ার্কে ট্রান্সফার হবে।',
      chooseFiles: 'ফাইল বেছে নিন',
      urlPlaceholder: 'https://example.org — ডিভাইসে লিংক খুলুন',
      openOnDevice: 'লিংক খুলুন',
      queueTitle: 'চলমান ট্রান্সফার',
      historyTitle: 'ট্রান্সফার হিস্ট্রি',
      completed: 'সম্পন্ন',
      transferring: 'পাঠানো হচ্ছে',
      cancelled: 'বাতিল',
      emptyHistory: 'এখনো কোনো ফাইল ট্রান্সফার হয়নি।',
    },
    remote: {
      title: 'রিমোট ইনপুট',
      subtitle: 'এই উইন্ডোটিকে ওয়্যারলেস টাচপ্যাড, কিবোর্ড বা প্রেজেন্টেশন রিমোট হিসেবে ব্যবহার করুন।',
      tabTouchpad: 'টাচপ্যাড',
      tabKeyboard: 'কিবোর্ড',
      tabPresenter: 'প্রেজেন্টার',
      touchpadHint: 'এখানে পয়েন্টার নাড়ান · ক্লিক বা ট্যাপ করুন',
      leftClick: 'বাম',
      middleClick: 'মাঝ',
      rightClick: 'ডান',
      scrollStrip: 'স্ক্রল',
      sensitivity: 'পয়েন্টার স্পিড',
      tapToClick: 'ট্যাপে ক্লিক',
      keyboardPlaceholder: 'ডিভাইসে সরাসরি টাইপ করতে এখানে টেক্সট লিখুন...',
      sendText: 'টেক্সট পাঠান',
      specialKeys: 'বিশেষ কী ও শর্টকাট',
      presenterSlide: 'স্লাইড কন্ট্রোল',
      prevSlide: 'পূর্ববর্তী',
      nextSlide: 'পরবর্তী',
      startShow: 'স্লাইডশো শুরু',
      blackScreen: 'ব্ল্যাংক স্ক্রিন',
      laserPadHint: 'ভার্চুয়াল পয়েন্টার দেখাতে ধরে ড্র্যাগ করুন',
    },
    media: {
      title: 'মিডিয়া ও অডিও',
      subtitle: 'সক্রিয় MPRIS প্লেয়ার ও ডিভাইসের অডিও ভলিউম নিয়ন্ত্রণ করুন।',
      players: 'মিডিয়া প্লেয়ার',
      systemAudio: 'সিস্টেম ভলিউম',
      defaultOutput: 'ডিফল্ট',
      mute: 'মিউট',
      unmute: 'আনমিউট',
      microphone: 'মাইক্রোফোন',
    },
    notifications: {
      title: 'নোটিফিকেশন',
      subtitle: 'ফোনের নোটিফিকেশন দেখুন, অপ্রয়োজনীয় অ্যাপ মিউট করুন ও সরাসরি রিপ্লাই দিন।',
      replyPlaceholder: 'দ্রুত রিপ্লাই লিখুন...',
      simulateNew: 'টেস্ট নোটিফিকেশন',
      mutedApps: 'মিউট করা অ্যাপ',
      muteApp: 'মিউট করুন',
      unmuteApp: 'আনমিউট করুন',
      emptyTitle: 'নতুন কোনো নোটিফিকেশন নেই',
      emptyDesc: 'পেয়ার করা ডিভাইসের নোটিফিকেশন এখানে দেখা যাবে।',
    },
    messages: {
      title: 'মেসেজ',
      subtitle: 'ফোনের সাথে সিংক হওয়া SMS কথোপকথন পড়ুন এবং রিপ্লাই দিন।',
      newMessage: 'নতুন মেসেজ',
      recipientPlaceholder: 'যোগাযোগের নাম',
      phonePlaceholder: '+880 17XX XXXXXX',
      messagePlaceholder: 'মেসেজ লিখুন...',
      copyOtp: 'কোড কপি',
      autoReplyNote: 'লোকাল এনক্রিপ্টেড চ্যানেলে সিংক হচ্ছে',
    },
    commands: {
      title: 'কমান্ড চালান',
      subtitle: 'সংযুক্ত ডিভাইসে সংরক্ষিত শেল কমান্ড দূর থেকে চালান।',
      addCommand: 'কমান্ড যোগ করুন',
      editCommand: 'কমান্ড সম্পাদনা',
      commandName: 'কমান্ডের নাম',
      shellCommand: 'শেল কমান্ড',
      category: 'ক্যাটাগরি',
      lastOutput: 'সর্বশেষ আউটপুট',
      emptyTitle: 'কোনো কমান্ড নেই',
    },
    storage: {
      title: 'ফাইল ব্রাউজ',
      subtitle: 'এনক্রিপ্টেড SFTP-এর মাধ্যমে ডিভাইসের ফোল্ডার ব্রাউজ করুন।',
      listView: 'তালিকা',
      gridView: 'গ্রিড',
      emptyFolder: 'এই ফোল্ডারটি খালি।',
      mountInfo: 'লোকাল SFTP কানেকশন',
    },
    settings: {
      title: 'সেটিংস ও প্লাগইন',
      subtitle: 'ম্যাটেরিয়াল থ্রি থিম, ভাষা, ডিভাইসের নাম ও প্লাগইন সাজান।',
      appearance: 'চেহারা ও থিম',
      themeMode: 'থিম মোড',
      accentColor: 'ম্যাটেরিয়াল থ্রি রঙ',
      language: 'ভাষা',
      deviceIdentity: 'এই ডিভাইস',
      deviceName: 'প্রদর্শিত নাম',
      discoverable: 'লোকাল নেটওয়ার্কে দৃশ্যমান',
      discoverableDesc: 'একই ওয়াই-ফাইয়ে থাকা ডিভাইসগুলো পেয়ার অনুরোধ পাঠাতে পারবে।',
      pluginsTitle: 'প্লাগইনসমূহ',
      pluginsSubtitle: 'নির্বাচিত ডিভাইসের জন্য আলাদা KDE Connect মডিউল চালু বা বন্ধ করুন।',
      syncPreferences: 'ইন্টারফেস পছন্দ',
      compactMode: 'কম্প্যাক্ট লেআউট',
      compactModeDesc: 'ডেস্কটপে আরও তথ্য দেখতে স্পেসিং কিছুটা কমান।',
    },
  },
};
