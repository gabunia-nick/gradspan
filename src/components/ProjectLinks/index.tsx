import { useRef } from 'react';
import Icon from 'components/Icon';
import licenseUrl from '../../../LICENSE?url';
import cssLicenseUrl from '../../../EXPORTED_CSS_LICENSE.txt?url&no-inline';

const sourceUrl = import.meta.env.VITE_SOURCE_URL || import.meta.env.GITHUB_SOURCE_URL ||
  (import.meta.env.DEV ? 'https://github.com/gabunia-nick/gradspan' : '');

const SourceLink = () => sourceUrl ? (
  <a href={sourceUrl} target="_blank" rel="noopener noreferrer">Source code</a>
) : null;

export const LicenseFooter = () => {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <footer className="project-links">
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Icon name="info" />License
      </button>
      <SourceLink />
      <dialog ref={dialog} aria-labelledby="license-heading">
        <div className="popover-heading">
          <h2 id="license-heading">Gradspan</h2>
          <button type="button" className="icon-button" aria-label="Close license" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <p>Copyright © 2026 gabunia-nick</p>
        <h3>Exported CSS</h3>
        <p>You can use, change, share and sell exported CSS, including Mint Silk, without crediting Gradspan or publishing your project’s source code. <a href={cssLicenseUrl} target="_blank" rel="noopener noreferrer">Exported CSS license</a></p>
        <h3>Gradspan editor</h3>
        <p>You can use, modify, distribute and sell Gradspan under the GNU Affero General Public License, version 3 only. Gradspan comes without warranty.</p>
        <p>If you distribute a modified editor, keep it under the AGPL and provide the corresponding source as required by the license. If people use your modified editor over a network, prominently offer them its source code for free.</p>
        <div className="license-links">
          <SourceLink />
          <a href={licenseUrl} target="_blank" rel="noopener noreferrer">AGPL v3 license</a>
          <a href="./THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener noreferrer">Third-party notices</a>
        </div>
      </dialog>
    </footer>
  );
};
