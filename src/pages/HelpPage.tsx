import {Panel, ScrollView, TextColor, TextStyle, TextView, Toast} from '@wearables-ui-toolkit/mrbd';
import {useNavigate} from 'react-router-dom';
import {toggleReversed} from '../gesture';
import {DockedPage} from './Shared';

const SECTIONS: [string, string][] = [
  ['SELECT', 'Quickly pinch your index finger and thumb together to choose whatever is in focus.'],
  ['SCROLL', 'Pinch and hold, then rotate your wrist left to move down the rows and right to move up. If it goes the wrong way, pick Reverse scroll below.'],
  ['LISTS', 'The home screen shows your lists, such as Home Work or Yard Work. Pick one to open its tasks.'],
  ['DONE', 'Turn a task’s switch on to mark it complete. Turn it off to reopen it.'],
  ['ADD', 'Pick Add list or Add task, then pick the text field. Dictate by voice, handwrite, or type, then pick the add button.'],
  ['DELETE', 'Pick Delete, turn on the switch for each row to remove, then pick the delete button at the bottom.'],
  ['BACK', 'Use the system Back gesture on your Neural Band to return to the previous screen.'],
  ['KEY', 'Your private key goes on the end of the address once, like ?key=YourKey. It is remembered after that. Keep it secret.'],
  ['PHONE', 'Open the manage page in any phone or computer browser to add, tick off and delete tasks. Sync links it with your glasses.'],
];

export function HelpPage() {
  const navigate = useNavigate();
  return (
    <DockedPage header="Help" actions={[
        {title: 'Reverse scroll', onClick: () => Toast.show(toggleReversed() ? 'Scroll reversed' : 'Scroll normal')},
        {title: 'Sync', onClick: () => navigate('/sync')},
        {title: 'Gesture test', onClick: () => navigate('/gesture-test')},
      ]}>
      <ScrollView insetForHeader tabIndex={0} ariaLabel="Help">
        <Panel width="100%">
          <div className="content-inset">
            {SECTIONS.flatMap(([label, body]) => [
              <TextView key={label} as="p" textStyle={TextStyle.LABEL} textColor={TextColor.SECONDARY}>
                {label}
              </TextView>,
              <TextView key={`${label}-body`} as="p" textStyle={TextStyle.BODY2}>
                {body}
              </TextView>,
            ])}
          </div>
        </Panel>
      </ScrollView>
    </DockedPage>
  );
}
