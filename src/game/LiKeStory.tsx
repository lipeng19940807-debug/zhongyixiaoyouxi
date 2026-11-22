import DoctorComicReader,{type DoctorComicReaderProps} from './DoctorComicReader';
import {DOCTOR_COMICS} from './doctor-comics';
export default function LiKeStory(props:Omit<DoctorComicReaderProps,'story'>){return <DoctorComicReader {...props} story={DOCTOR_COMICS[0]}/>;}
