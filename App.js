import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  Modal,
  Alert,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Optional: Paste your GitHub Gist Raw URL here later for remote updates
const REMOTE_CATALOG_URL = '';

const PLATFORMS = ['All', 'Originals', 'Sci-Fi Hub', 'Action Vault', 'Classics'];

const DEFAULT_MOVIES = [
  {
    id: '1',
    title: 'Tears of Steel',
    year: '2012',
    platform: 'Sci-Fi Hub',
    rating: '8.4',
    poster: 'https://wikimedia.org',
    servers: [
      {
        name: 'Server 1 (HD)',
        url: 'https://googleapis.com',
      },
    ],
    description: 'Warriors and scientists gather in Amsterdam to stop destructive robots.',
  },
  {
    id: '2',
    title: 'Sintel',
    year: '2010',
    platform: 'Originals',
    rating: '8.9',
    poster: 'https://wikimedia.org',
    servers: [
      {
        name: 'Server 1 (HD)',
        url: 'https://googleapis.com',
      },
    ],
    description: 'A lonely young woman searches for her lost baby dragon across dangerous lands.',
  },
  {
    id: '3',
    title: 'Big Buck Bunny',
    year: '2008',
    platform: 'Classics',
    rating: '8.1',
    poster: 'https://wikimedia.org',
    servers: [
      {
        name: 'Server 1 (HD)',
        url: 'https://googleapis.com',
      },
    ],
    description: 'A giant, gentle rabbit deals with three bullying rodents in the forest.',
  },
];

const STORAGE_KEY = '@my_movie_library_v1';

export default function App() {
  const [movies, setMovies] = useState(DEFAULT_MOVIES);
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMovie, setActiveMovie] = useState(DEFAULT_MOVIES[0]);
  const [activeServerIndex, setActiveServerIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Add Movie Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState('Originals');
  const [newPoster, setNewPoster] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');

  useEffect(() => {
    const loadLibrary = async () => {
      try {
        let combined = [...DEFAULT_MOVIES];

        if (REMOTE_CATALOG_URL) {
          const res = await fetch(REMOTE_CATALOG_URL);
          const remoteData = await res.json();
          if (Array.isArray(remoteData)) {
            combined = remoteData;
          }
        }

        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          combined = [...parsed, ...combined];
        }

        setMovies(combined);
        if (combined.length > 0) setActiveMovie(combined[0]);
      } catch (e) {
        console.log('Failed to load library:', e);
      }
    };
    loadLibrary();
  }, []);

  const handleAddMovie = async () => {
    if (!newTitle.trim() || !newVideoUrl.trim()) {
      Alert.alert('Missing Info', 'Please enter a movie title and a direct video URL.');
      return;
    }

    const movieEntry = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      year: new Date().getFullYear().toString(),
      platform: newPlatform,
      rating: '9.0',
      poster:
        newPoster.trim() ||
        'https://placeholder.com',
      servers: [{ name: 'Server 1', url: newVideoUrl.trim() }],
      description: 'Added to personal movie library.',
    };

    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const existingCustom = saved ? JSON.parse(saved) : [];
      const updatedCustom = [movieEntry, ...existingCustom];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedCustom));

      setMovies([movieEntry, ...movies]);
      setActiveMovie(movieEntry);
      setNewTitle('');
      setNewPoster('');
      setNewVideoUrl('');
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Error', 'Could not save movie.');
    }
  };

  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      const matchesPlatform =
        selectedPlatform === 'All' || movie.platform === selectedPlatform;
      const matchesSearch = movie.title
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesPlatform && matchesSearch;
    });
  }, [movies, selectedPlatform, searchQuery]);

  const handleSelectMovie = (movie) => {
    setActiveMovie(movie);
    setActiveServerIndex(0);
    setIsPlaying(true);
  };

  const renderPosterCard = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => handleSelectMovie(item)}>
      <Image source={{ uri: item.poster }} style={styles.poster} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{item.platform}</Text>
      </View>
      <Text style={styles.cardTitle} numberOfLines={1}>
        {item.title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a0a" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.logo}>
          NETMIRROR<Text style={styles.logoAccent}>UI</Text>
        </Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search..."
          placeholderTextColor="#777"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Platform Filter Pills */}
      <View style={styles.platformRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {PLATFORMS.map((platform) => {
            const active = selectedPlatform === platform;
            return (
              <TouchableOpacity
                key={platform}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setSelectedPlatform(platform)}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {platform}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Video Player / Hero Banner */}
        <View style={styles.playerBox}>
          {isPlaying && activeMovie ? (
            <View style={{ flex: 1 }}>
              <Video
                style={styles.video}
                source={{ uri: activeMovie.servers[activeServerIndex]?.url }}
                useNativeControls
                resizeMode={ResizeMode.CONTAIN}
                shouldPlay
              />
              <View style={styles.serverBar}>
                <Text style={styles.serverLabel}>Source:</Text>
                {activeMovie.servers.map((srv, idx) => (
                  <TouchableOpacity
                    key={`${srv.name}-${idx}`}
                    style={[
                      styles.serverBtn,
                      activeServerIndex === idx && styles.serverBtnActive,
                    ]}
                    onPress={() => setActiveServerIndex(idx)}
                  >
                    <Text style={styles.serverBtnText}>{srv.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            activeMovie && (
              <View style={styles.hero}>
                <Image
                  source={{ uri: activeMovie.poster }}
                  style={styles.heroBg}
                />
                <View style={styles.heroContent}>
                  <Text style={styles.heroTag}>
                    {activeMovie.platform} • ★ {activeMovie.rating} •{' '}
                    {activeMovie.year}
                  </Text>
                  <Text style={styles.heroTitle}>{activeMovie.title}</Text>
                  <Text style={styles.heroDesc} numberOfLines={2}>
                    {activeMovie.description}
                  </Text>
                  <TouchableOpacity
                    style={styles.watchBtn}
                    onPress={() => setIsPlaying(true)}
                  >
                    <Text style={styles.watchBtnText}>▶ Watch Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )
          )}
        </View>

        {/* Filtered Catalog */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {searchQuery
              ? `Results for "${searchQuery}"`
              : `${selectedPlatform} Catalog`}
          </Text>
          {filteredMovies.length === 0 ? (
            <Text style={styles.emptyText}>No movies match your filter.</Text>
          ) : (
            <FlatList
              data={filteredMovies}
              renderItem={renderPosterCard}
              keyExtractor={(item) => item.id}
              horizontal
showsHorizontalScrollIndicator={false}
/>
)}
{/* All Library Row */}
<FlatList
data={[...movies].reverse()}
renderItem={renderPosterCard}
keyExtractor={(item) => all-${item.id}}
horizontal
showsHorizontalScrollIndicator={false}
/>

{/* Add Movie Modal */}


<TouchableOpacity
style={styles.cancelBtn}
onPress={() => setModalVisible(false)}
>
);
}
const styles = StyleSheet.create({
container: { flex: 1, backgroundColor: '#0a0a0a' },
topBar: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
paddingHorizontal: 14,
paddingVertical: 10,
},
logo: { color: '#fff', fontSize: 17, fontWeight: '900', letterSpacing: 1 },
logoAccent: { color: '#e50914' },
searchInput: {
backgroundColor: '#1a1a1a',
color: '#fff',
paddingHorizontal: 12,
paddingVertical: 6,
borderRadius: 20,
width: '42%',
fontSize: 13,
borderWidth: 1,
borderColor: '#2a2a2a',
},
addBtn: {
backgroundColor: '#e50914',
paddingHorizontal: 12,
paddingVertical: 7,
borderRadius: 16,
},
addBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
platformRow: { paddingHorizontal: 14, paddingBottom: 10 },
pill: {
paddingHorizontal: 14,
paddingVertical: 6,
borderRadius: 16,
backgroundColor: '#181818',
marginRight: 8,
borderWidth: 1,
borderColor: '#292929',
},
pillActive: { backgroundColor: '#e50914', borderColor: '#e50914' },
pillText: { color: '#bbb', fontSize: 12, fontWeight: '600' },
pillTextActive: { color: '#fff' },
playerBox: { width: '100%', height: 260, backgroundColor: '#000' },
video: { width: '100%', height: 215 },
serverBar: {
flexDirection: 'row',
alignItems: 'center',
backgroundColor: '#121212',
paddingHorizontal: 12,
height: 45,
},
serverLabel: { color: '#888', fontSize: 12, marginRight: 8 },
serverBtn: {
backgroundColor: '#222',
paddingHorizontal: 10,
paddingVertical: 4,
borderRadius: 4,
marginRight: 8,
},
serverBtnActive: { backgroundColor: '#e50914' },
serverBtnText: { color: '#fff', fontSize: 11, fontWeight: '600' },
hero: { flex: 1, justifyContent: 'flex-end' },
heroBg: { ...StyleSheet.absoluteFillObject, opacity: 0.45 },
heroContent: { padding: 16, backgroundColor: 'rgba(0,0,0,0.5)' },
heroTag: { color: '#e50914', fontSize: 12, fontWeight: '700', marginBottom: 4 },
heroTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
heroDesc: { color: '#ccc', fontSize: 12, marginTop: 4, marginBottom: 10 },
watchBtn: {
backgroundColor: '#e50914',
paddingVertical: 8,
paddingHorizontal: 20,
borderRadius: 6,
alignSelf: 'flex-start',
},
watchBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
section: { paddingHorizontal: 14, marginTop: 18 },
sectionTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
emptyText: { color: '#777', fontSize: 13 },
card: { width: 118, marginRight: 12 },
poster: { width: 118, height: 175, borderRadius: 8, backgroundColor: '#1f1f1f' },
badge: {
position: 'absolute',
top: 6,
left: 6,
backgroundColor: 'rgba(0,0,0,0.75)',
paddingHorizontal: 6,
paddingVertical: 2,
borderRadius: 4,
},
badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
cardTitle: { color: '#e0e0e0', fontSize: 12, marginTop: 6, fontWeight: '500' },
modalOverlay: {
flex: 1,
backgroundColor: 'rgba(0,0,0,0.85)',
justifyContent: 'center',
padding: 20,
},
modalCard: {
backgroundColor: '#161616',
borderRadius: 12,
padding: 20,
borderWidth: 1,
borderColor: '#2c2c2c',
},
modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 14 },
input: {
backgroundColor: '#0e0e0e',
color: '#fff',
borderWidth: 1,
borderColor: '#333',
borderRadius: 8,
padding: 12,
marginBottom: 12,
fontSize: 14,
},
modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 },
cancelBtn: {
backgroundColor: '#333',
paddingVertical: 10,
paddingHorizontal: 16,
borderRadius: 8,
marginRight: 10,
},
saveBtn: {
backgroundColor: '#e50914',
paddingVertical: 10,
paddingHorizontal: 16,
borderRadius: 8,
},
btnText: { color: '#fff', fontWeight: 'bold' },
});
