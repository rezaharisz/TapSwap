import appTheme from '../theme';

export default {
  color: {
    overlay: 'rgba(0,0,0,0.5)',
    gray1: '#E5E5E5',
    gray2: '#D9D9D9',
    gray4: '#899FB0',
    gray6: '#F5F6F6',
    gray14: '#A4ADBE',
    gray15: '#727272',

    red: '#C4122F',
    redSoft: '#FFECEC',
    green: '#3DAE4F',
    greenSoft: '#DFFBE6',
    orange: '#E27413',
    orangeSoft: '#FFF7E5',
    blue: '#0A5EB0',
    blueSoft: '#DAECF4',

    // Safety card and price band levels
    levelGreen: '#3DAE4F',
    levelGreenSoft: '#DFFBE6',
    levelYellow: '#E2A013',
    levelYellowSoft: '#FFF7E5',
    levelRed: '#C4122F',
    levelRedSoft: '#FFECEC',

    light: '#FFFFFF',
    dark: '#0D0D0D',
    darkTranslucent: 'rgba(0,0,0,0.2)',
    hint: '#899FB0',
    warning: '#E53E3E',
    warningSoft: '#FCECEC',
    warningSoftBorder: '#F5BCBC',
    disable: '#EFEFEF',
    toastSuccess: '#69C779',
    toastError: '#FE6301',
    toastInfo: '#87CEFA',

    borderCard: '#E3EEE8',

    ...appTheme.color,
  },

  buttonOpacity: 0.8,
  disabledOpacity: 0.5,
};
