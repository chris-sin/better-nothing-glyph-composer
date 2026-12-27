import { Route, Switch, useLocation } from 'wouter';
import App from './App';
import { kMatrixPaths } from './components/app/change_phone';
import type { MatrixDeviceId } from './lib/devices';
import MatrixPage from './matrix/matrix_page';

const matrixPhones = Object.entries(kMatrixPaths) as [MatrixDeviceId, string][];
const matrixPattern = new RegExp(`^(?:${matrixPhones.map(([, path]) => path).join('|')})/?$`);

function MatrixRoute() {
  const [location] = useLocation();
  const [phone] = matrixPhones.find(([, path]) => location.startsWith(path)) ?? matrixPhones[0];
  return <MatrixPage phone={phone} />;
}

/** `/` is the timeline editor. The phones with a matrix share the other one. */
export default function Routes() {
  return (
    <Switch>
      {/* One route for all of them, so that the song stays open when the phone changes. */}
      <Route path={matrixPattern}>
        <MatrixRoute />
      </Route>
      <Route path="/" component={App} />
    </Switch>
  );
}
