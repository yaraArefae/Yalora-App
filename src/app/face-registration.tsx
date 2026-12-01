import { CameraView, useCameraPermissions } from 'expo-camera';
import { Directory, File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const angles = ['Front', 'Left', 'Right', 'Up', 'Down'] as const;
type Photos = Partial<Record<(typeof angles)[number], string>>;
const folder = () => new Directory(Paths.document, 'yalora-face');

export default function FaceRegistration() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [photos, setPhotos] = useState<Photos>({});
  const [saved, setSaved] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const next = angles.find(a => !photos[a]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    try {
      const manifest = new File(folder(), 'manifest.json');
      if (manifest.exists) {
        const data = JSON.parse(manifest.textSync()) as Record<string,string>;
        const restored: Photos = {};
        for (const a of angles) {
          if (data[a]) {
            const f = new File(folder(), data[a]);
            if (f.exists) restored[a] = f.uri;
          }
        }
        setPhotos(restored);
        setSaved(angles.every(a => !!restored[a]));
      }
    } catch { setMessage('Could not load saved photos.'); }
  }, []);

  function start() {
    setPhotos({}); setSaved(false); setReady(false);
    setCapturing(true); setMessage(''); setConfirmDelete(false);
  }

  async function capture() {
    if (!camera.current || !next || busy || !ready) return;
    setBusy(true);
    try {
      const result = await camera.current.takePictureAsync({ quality: 0.7 });
      if (!result?.uri) throw new Error('No photo');
      setPhotos(p => ({ ...p, [next]: result.uri }));
      if (next === 'Down') setCapturing(false);
    } catch { setMessage('Capture failed. Please try again.'); }
    finally { setBusy(false); }
  }

  function save() {
    if (next || busy || saved) return;
    setBusy(true);
    try {
      const dir = folder();
      dir.create({ idempotent: true, intermediates: true });
      const manifest = new File(dir, 'manifest.json');
      const old = manifest.exists ? JSON.parse(manifest.textSync()) : {};
      const names: Record<string,string> = {};
      const updated: Photos = {};
      const version = Date.now();
      for (const a of angles) {
        const name = `${version}-${a}.jpg`;
        const dest = new File(dir, name);
        new File(photos[a]!).copy(dest);
        names[a] = name; updated[a] = dest.uri;
      }
      if (!manifest.exists) manifest.create();
      manifest.write(JSON.stringify(names));
      for (const name of Object.values(old)) {
        if (typeof name === 'string' && /^\d+-(Front|Left|Right|Up|Down)\.jpg$/.test(name)) {
          const f = new File(dir, name); if (f.exists) f.delete();
        }
      }
      setPhotos(updated); setSaved(true); setMessage('Photos saved on this device.');
    } catch { setMessage('Could not save photos. Please try again.'); }
    finally { setBusy(false); }
  }

  function remove() {
    try {
      const dir = folder(); if (dir.exists) dir.delete();
      setPhotos({}); setSaved(false); setCapturing(false); setReady(false);
      setConfirmDelete(false); setConsent(false); setMessage('Saved face photos deleted from this device.');
    } catch { setMessage('Delete failed. Please try again.'); }
  }

  function button(label: string, action: () => void, disabled = false, danger = false) {
    return <Pressable disabled={disabled} onPress={action} style={[styles.button, danger && styles.danger, disabled && {opacity: 0.45}]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
  }

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    {button('← Patient Profile', () => router.back(), busy)}
    <Text style={styles.title}>Face ID</Text>
    <Text style={styles.body}>Patient Face Registration</Text>
    <Text style={styles.body}>Capture five angles of the same consenting patient. Photos are stored locally for this prototype.</Text>
    {Platform.OS === 'web' ? <Text style={styles.body}>Open this screen in Expo Go on your phone to capture and save photos.</Text> : <>
      <Text style={styles.status}>{saved ? 'Photos saved locally' : `${angles.filter(a => photos[a]).length} / 5 angles captured`}</Text>
      <View style={styles.grid}>{angles.map(a => <View key={a} style={styles.tile}>
        {photos[a] ? <Image source={{uri: photos[a]}} style={styles.photo}/> : <View style={styles.placeholder}><Text style={styles.body}>◎</Text></View>}
        <Text style={styles.body}>{a} {photos[a] ? '✓' : ''}</Text>
      </View>)}</View>
      {!capturing && (next || saved) && <>
        {button(consent ? '✓ Patient consent confirmed' : 'Confirm patient consent', () => setConsent(!consent), busy)}
        {button(saved ? 'Update Face' : 'Register Face', async () => {
          if (!permission?.granted) { const result = await requestPermission(); if (!result.granted) {setMessage('Camera permission required.'); return;} }
          start();
        }, !consent || busy)}
      </>}
      {capturing && <View style={styles.card}>
        <Text style={styles.status}>Look {next === 'Front' ? 'straight' : next?.toLowerCase()}</Text>
        <CameraView ref={camera} facing="front" style={styles.camera} onCameraReady={() => setReady(true)} />
        {button(busy ? 'Capturing...' : 'Capture Photo', capture, busy || !ready)}
      </View>}
      {!next && !saved && button('Save Face', save, busy)}
      {button('Delete Face', () => setConfirmDelete(true), busy, true)}
      {confirmDelete && <View style={styles.card}><Text style={styles.body}>Delete all saved face photos from this device?</Text>{button('Confirm Delete', remove, busy, true)}{button('Cancel', () => setConfirmDelete(false))}</View>}
      {!!message && <Text style={styles.body}>{message}</Text>}
    </>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  screen: {flex:1, backgroundColor:'#FFF5F8'}, content:{padding:20,paddingTop:45,paddingBottom:90,gap:14},
  title:{fontSize:30,fontWeight:'bold',color:'#9D4167'}, body:{fontSize:16,color:'#5D2940',lineHeight:23},
  status:{fontSize:18,fontWeight:'bold',color:'#9D4167'}, grid:{flexDirection:'row',flexWrap:'wrap',gap:10},
  tile:{width:'30%',backgroundColor:'#FFEBF2',padding:8,borderRadius:12,alignItems:'center'},
  photo:{width:'100%',aspectRatio:1,borderRadius:8}, placeholder:{width:'100%',aspectRatio:1,backgroundColor:'#FADCE8',borderRadius:8,alignItems:'center',justifyContent:'center'},
  card:{backgroundColor:'#FFEBF2',padding:14,borderRadius:15,gap:12}, camera:{width:'100%',height:320,borderRadius:12,overflow:'hidden'},
  button:{backgroundColor:'#9D4167',padding:16,borderRadius:12,alignItems:'center'}, buttonText:{color:'#FFFFFF',fontSize:16,fontWeight:'bold'}, danger:{backgroundColor:'#A62945'},
});
